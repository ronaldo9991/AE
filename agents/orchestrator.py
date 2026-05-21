from __future__ import annotations

import logging
import time
from typing import Optional

from agents.base_agent import HermesAgent
from agents.triage import RestaurantTriageAgent
from agents.responder import RestaurantResponderAgent
from agents.telegram_broadcast import TelegramBroadcastAgent
from agents.escalation import EscalationAgent
from tools import db_tool
from tools.owner_registry import get_owner_config, is_registered

log = logging.getLogger(__name__)


GENERIC_REPLY = "Hi! This is AENS AI. We'll be with you shortly."


class OrchestratorAgent(HermesAgent):
    name = "Orchestrator"
    role_description = "Entry point. Routes inbound messages through triage → responder → broadcast → escalation → memory."

    def __init__(self) -> None:
        self.triage_agent = RestaurantTriageAgent()
        self.responder_agent = RestaurantResponderAgent()
        self.broadcast_agent = TelegramBroadcastAgent()
        self.escalation_agent = EscalationAgent()
        self.handlers = {}

    async def handle_inbound(self, *, phone: str, message: str, channel: str = "whatsapp") -> dict:
        t0 = time.time()
        phone_norm = "".join(c for c in str(phone) if c.isdigit())
        pipeline: dict = {
            "phone": phone_norm,
            "channel": channel,
            "inbound": message,
            "registered": False,
            "agents": [],
        }

        await db_tool.save_message(phone_norm, "user", message, channel=channel)
        await db_tool.save_trace(phone_norm, self.name, thought=f"inbound {channel} from {phone_norm}", level="info")

        registered = is_registered(phone_norm)
        pipeline["registered"] = registered

        # ====== Unregistered: generic reply, stop pipeline ======
        if not registered:
            await db_tool.upsert_owner_profile(
                phone_norm,
                owner_name="Unknown",
                restaurant_name="",
                city="",
                channel="wa" if channel == "whatsapp" else "tg",
                first_message=message,
                intent="new",
                status="new",
                lead_score=3,
            )
            await db_tool.save_message(phone_norm, "assistant", GENERIC_REPLY, channel=channel)
            await db_tool.save_trace(phone_norm, self.name, thought="unregistered owner — generic reply only", level="warn")
            pipeline["reply"] = GENERIC_REPLY
            pipeline["total_ms"] = int((time.time() - t0) * 1000)
            return pipeline

        owner_cfg = get_owner_config(phone_norm) or {}

        # ====== Triage (skipped for registration but we still classify intent) ======
        t_triage = time.time()
        triage_out = await self.triage_agent.triage(
            message,
            context={"is_registered": True, "owner": owner_cfg.get("owner_name", "")},
        )
        triage_ms = int((time.time() - t_triage) * 1000)
        pipeline["agents"].append({"name": "Triage", "status": "success", "ms": triage_ms, "output": triage_out})
        await db_tool.save_trace(
            phone_norm,
            "Triage",
            thought=triage_out.get("reason", ""),
            tool_called="classify_intent+extract+score",
            tool_input={"message": message},
            tool_output=triage_out,
            duration_ms=triage_ms,
            level="info",
        )

        intent = triage_out.get("intent", "new_lead")
        intent_short = intent.replace("_lead", "")
        score = int(triage_out.get("score", 6))
        language = triage_out.get("language", "en")
        cuisine = triage_out.get("cuisine_type") or ""

        # ====== Responder ======
        t_resp = time.time()
        reply = await self.responder_agent.respond(
            message=message,
            owner_name=owner_cfg.get("owner_name", ""),
            restaurant_name=owner_cfg.get("restaurant_name", ""),
            city=owner_cfg.get("city", ""),
            intent=intent,
            language=language,
            pain_point=triage_out.get("pain_point", ""),
        )
        resp_ms = int((time.time() - t_resp) * 1000)
        pipeline["agents"].append({"name": "Responder", "status": "success", "ms": resp_ms, "output": {"reply": reply}})
        await db_tool.save_trace(
            phone_norm,
            "Responder",
            thought=f"draft generated for intent={intent}",
            tool_called="wa.send_message",
            tool_input={"to": phone_norm, "body": reply[:200]},
            tool_output={"ok": True, "len": len(reply)},
            duration_ms=resp_ms,
            level="tool",
        )

        await db_tool.save_message(phone_norm, "assistant", reply, channel=channel)
        pipeline["reply"] = reply

        # ====== Persist owner profile ======
        await db_tool.upsert_owner_profile(
            phone_norm,
            owner_name=owner_cfg.get("owner_name", ""),
            restaurant_name=owner_cfg.get("restaurant_name", ""),
            city=owner_cfg.get("city", ""),
            cuisine_type=cuisine,
            language=language,
            lead_score=score,
            intent=intent_short,
            channel="wa" if channel == "whatsapp" else "tg",
            status="hot" if intent == "hot_lead" else "contacted",
            first_message=message,
        )

        # ====== Telegram broadcast (lead card + voice) ======
        t_bcast = time.time()
        lead_code = f"R-{int(time.time()) % 10000:04d}"
        bcast_out = await self.broadcast_agent.broadcast(
            lead={
                "phone": phone_norm,
                "lead_code": lead_code,
                "owner_name": owner_cfg.get("owner_name", ""),
                "restaurant_name": owner_cfg.get("restaurant_name", ""),
                "city": owner_cfg.get("city", ""),
                "cuisine_type": cuisine,
                "intent": intent,
                "score": score,
                "first_message": message,
            },
        )
        bcast_ms = int((time.time() - t_bcast) * 1000)
        pipeline["agents"].append({"name": "Telegram Broadcast", "status": "success", "ms": bcast_ms, "output": bcast_out})
        await db_tool.save_trace(
            phone_norm,
            "Telegram Broadcast",
            thought="posted lead card + voice note to ops group",
            tool_called="tg.post_card+tts.synth",
            tool_input={"lead": lead_code, "voice": "hermes-en"},
            tool_output=bcast_out,
            duration_ms=bcast_ms,
            level="tool",
        )

        # ====== Escalation if hot ======
        if intent == "hot_lead" or score >= 8:
            esc = await self.escalation_agent.escalate(
                {
                    "phone": phone_norm,
                    "owner_name": owner_cfg.get("owner_name", ""),
                    "restaurant_name": owner_cfg.get("restaurant_name", ""),
                    "score": score,
                    "reason": triage_out.get("reason", "hot lead"),
                }
            )
            pipeline["agents"].append({"name": "Escalation", "status": "success", "ms": 0, "output": esc})
            await db_tool.save_trace(phone_norm, "Escalation", thought="hot lead alert sent", tool_called="operator_alert", tool_output=esc, level="warn")

        pipeline["total_ms"] = int((time.time() - t0) * 1000)
        pipeline["lead_code"] = lead_code
        return pipeline
