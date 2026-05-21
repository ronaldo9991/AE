from __future__ import annotations

import logging

from agents.base_agent import HermesAgent
from tools import telegram_tool
from tools.db_tool import save_telegram_post, update_telegram_voice_status

log = logging.getLogger(__name__)


class TelegramBroadcastAgent(HermesAgent):
    name = "Telegram Broadcast"
    role_description = (
        "You post structured lead cards and synthesise voice summaries to the AENS ops Telegram group. "
        "You also flag hot leads with priority alerts."
    )

    tools = [
        {
            "name": "post_lead_card",
            "description": "Post a structured lead card to the Telegram ops group.",
            "parameters": {"type": "object", "properties": {
                "phone": {"type": "string"}, "owner_name": {"type": "string"},
                "restaurant_name": {"type": "string"}, "city": {"type": "string"},
                "intent": {"type": "string"}, "score": {"type": "integer"},
                "first_message": {"type": "string"}, "cuisine": {"type": "string"},
            }, "required": ["phone"]},
        },
        {
            "name": "send_voice_summary",
            "description": "Generate a voice note summary of the lead and send it.",
            "parameters": {"type": "object", "properties": {
                "owner_name": {"type": "string"}, "restaurant_name": {"type": "string"},
                "city": {"type": "string"}, "intent": {"type": "string"},
                "score": {"type": "integer"}, "first_message": {"type": "string"},
            }},
        },
        {
            "name": "flag_hot_lead",
            "description": "Send a priority hot-lead alert.",
            "parameters": {"type": "object", "properties": {
                "phone": {"type": "string"}, "owner_name": {"type": "string"},
                "restaurant_name": {"type": "string"}, "score": {"type": "integer"},
                "reason": {"type": "string"},
            }, "required": ["phone"]},
        },
    ]

    def __init__(self) -> None:
        self.handlers = {
            "post_lead_card": self._post_card,
            "send_voice_summary": self._send_voice,
            "flag_hot_lead": self._flag,
        }

    async def _post_card(self, **kwargs) -> dict:
        kwargs.setdefault("cuisine", kwargs.pop("cuisine_type", ""))
        res = await telegram_tool.post_lead_card(
            phone=kwargs.get("phone", ""),
            owner_name=kwargs.get("owner_name", ""),
            restaurant_name=kwargs.get("restaurant_name", ""),
            city=kwargs.get("city", ""),
            cuisine=kwargs.get("cuisine", ""),
            intent=kwargs.get("intent", "new"),
            score=int(kwargs.get("score", 5)),
            first_message=kwargs.get("first_message", ""),
        )
        return {"ok": res is not None, "telegram_response": res}

    async def _send_voice(self, **kwargs) -> dict:
        res, status = await telegram_tool.send_voice_summary(
            owner_name=kwargs.get("owner_name", ""),
            restaurant_name=kwargs.get("restaurant_name", ""),
            city=kwargs.get("city", ""),
            intent=kwargs.get("intent", "new"),
            score=int(kwargs.get("score", 5)),
            first_message=kwargs.get("first_message", ""),
        )
        return {"ok": status == "sent", "status": status}

    async def _flag(self, **kwargs) -> dict:
        res = await telegram_tool.flag_hot_lead(
            phone=kwargs.get("phone", ""),
            owner_name=kwargs.get("owner_name", ""),
            restaurant_name=kwargs.get("restaurant_name", ""),
            score=int(kwargs.get("score", 9)),
            reason=kwargs.get("reason", ""),
        )
        return {"ok": res is not None}

    async def broadcast(self, *, lead: dict) -> dict:
        """Convenience: post card + voice and persist the TG post row."""
        intent_short = lead.get("intent", "new").replace("_lead", "")
        post_id = await save_telegram_post(
            phone=lead.get("phone", ""),
            lead_code=lead.get("lead_code", ""),
            owner_name=lead.get("owner_name", ""),
            restaurant_name=lead.get("restaurant_name", ""),
            city=lead.get("city", ""),
            intent=intent_short,
            voice_status="generating",
        )
        card_res = await telegram_tool.post_lead_card(
            phone=lead.get("phone", ""),
            owner_name=lead.get("owner_name", ""),
            restaurant_name=lead.get("restaurant_name", ""),
            city=lead.get("city", ""),
            cuisine=lead.get("cuisine_type", ""),
            intent=intent_short,
            score=int(lead.get("score", 5)),
            first_message=lead.get("first_message", ""),
        )
        _, voice_status = await telegram_tool.send_voice_summary(
            owner_name=lead.get("owner_name", ""),
            restaurant_name=lead.get("restaurant_name", ""),
            city=lead.get("city", ""),
            intent=intent_short,
            score=int(lead.get("score", 5)),
            first_message=lead.get("first_message", ""),
        )
        await update_telegram_voice_status(post_id, voice_status)
        return {"card_posted": card_res is not None, "voice_status": voice_status, "post_id": post_id}
