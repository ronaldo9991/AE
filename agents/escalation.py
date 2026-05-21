from __future__ import annotations

import logging

from agents.base_agent import HermesAgent
from tools import telegram_tool

log = logging.getLogger(__name__)


class EscalationAgent(HermesAgent):
    name = "Escalation"
    role_description = "Triggered when a lead is hot. Alert the human operator and create a follow-up task."

    tools = [
        {
            "name": "send_operator_alert",
            "description": "Send a priority alert to the human operator.",
            "parameters": {"type": "object", "properties": {
                "phone": {"type": "string"}, "owner_name": {"type": "string"},
                "restaurant_name": {"type": "string"}, "score": {"type": "integer"},
                "reason": {"type": "string"},
            }, "required": ["phone"]},
        },
        {
            "name": "create_followup_task",
            "description": "Record a follow-up task with a priority.",
            "parameters": {"type": "object", "properties": {
                "lead_data": {"type": "object"}, "priority": {"type": "string"},
            }},
        },
    ]

    def __init__(self) -> None:
        self._tasks: list[dict] = []
        self.handlers = {
            "send_operator_alert": self._alert,
            "create_followup_task": self._task,
        }

    async def _alert(self, **kwargs) -> dict:
        res = await telegram_tool.flag_hot_lead(
            phone=kwargs.get("phone", ""),
            owner_name=kwargs.get("owner_name", ""),
            restaurant_name=kwargs.get("restaurant_name", ""),
            score=int(kwargs.get("score", 9)),
            reason=kwargs.get("reason", "Lead score above threshold"),
        )
        return {"ok": res is not None}

    async def _task(self, lead_data: dict | None = None, priority: str = "high") -> dict:
        task = {"lead": lead_data or {}, "priority": priority}
        self._tasks.append(task)
        return {"ok": True, "queued": len(self._tasks)}

    async def escalate(self, lead: dict) -> dict:
        a = await self._alert(
            phone=lead.get("phone", ""),
            owner_name=lead.get("owner_name", ""),
            restaurant_name=lead.get("restaurant_name", ""),
            score=int(lead.get("score", 9)),
            reason=lead.get("reason", "hot lead"),
        )
        t = await self._task(lead_data=lead, priority="high")
        return {"alerted": a["ok"], "task_id": t["queued"]}
