from __future__ import annotations

from agents.base_agent import HermesAgent
from tools import db_tool


class MemoryAgent(HermesAgent):
    name = "Memory"
    role_description = "Persist conversation messages and owner profiles in SQLite."

    tools = [
        {"name": "save_message", "description": "Save a message", "parameters": {"type": "object", "properties": {
            "phone": {"type": "string"}, "role": {"type": "string"}, "content": {"type": "string"}, "channel": {"type": "string"},
        }, "required": ["phone", "role", "content"]}},
        {"name": "get_conversation_history", "description": "Recent messages", "parameters": {"type": "object", "properties": {
            "phone": {"type": "string"}, "last_n": {"type": "integer"},
        }, "required": ["phone"]}},
        {"name": "upsert_owner_profile", "description": "Upsert profile", "parameters": {"type": "object", "properties": {
            "phone": {"type": "string"}, "owner_name": {"type": "string"}, "restaurant_name": {"type": "string"},
            "city": {"type": "string"}, "cuisine": {"type": "string"}, "lead_score": {"type": "integer"}, "status": {"type": "string"},
        }, "required": ["phone"]}},
    ]

    def __init__(self) -> None:
        self.handlers = {
            "save_message": db_tool.save_message,
            "get_conversation_history": db_tool.get_conversation_history,
            "upsert_owner_profile": db_tool.upsert_owner_profile,
            "get_owner_profile": db_tool.get_owner_profile,
            "check_is_known_owner": db_tool.check_is_known_owner,
        }
