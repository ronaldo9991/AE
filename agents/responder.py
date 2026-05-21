from __future__ import annotations

import logging

from agents.base_agent import HermesAgent
from tools.restaurant_kb import search_faq
from tools.hermes_tool import call_hermes

log = logging.getLogger(__name__)


LANG_GREETING = {
    "en": "Hi",
    "ta": "வணக்கம்",
    "hi": "नमस्ते",
    "te": "నమస్తే",
}


def template_reply(owner_name: str, restaurant_name: str, intent: str, language: str, pain_point: str = "") -> str:
    greeting = LANG_GREETING.get(language, "Hi")
    name_part = f" {owner_name}" if owner_name else ""
    rest_part = f" at {restaurant_name}" if restaurant_name else ""

    if intent in ("hot_lead", "hot"):
        return (
            f"{greeting}{name_part}! Thanks for reaching out{rest_part}. "
            "We can absolutely help automate your WhatsApp + Zomato/Swiggy workflow. "
            "Can I set up a 15-minute demo for you today? Reply YES and I'll send a slot."
        )
    if intent == "support":
        kb = search_faq(pain_point or intent) or search_faq("whatsapp_automation")
        return f"{greeting}{name_part}! {kb}\n\nWant me to schedule a quick walkthrough?"
    if intent == "spam":
        return ""  # silent
    # new_lead default
    return (
        f"{greeting}{name_part}! This is AENS AI — we help restaurants{rest_part} automate WhatsApp customer chats, "
        "menu updates, and Zomato/Swiggy operations. We start with a free 7-day demo on your live number. "
        "Would you like to see how it works?"
    )


class RestaurantResponderAgent(HermesAgent):
    name = "Responder"
    role_description = (
        "You are AENS AI sales assistant for restaurant owners in India. "
        "You help restaurant owners understand how AI-powered WhatsApp automation can grow their business. "
        "Be warm, professional, and speak the customer's language."
    )

    tools = [
        {
            "name": "generate_whatsapp_reply",
            "description": "Generate the final WhatsApp reply text.",
            "parameters": {
                "type": "object",
                "properties": {
                    "owner_name": {"type": "string"},
                    "restaurant_name": {"type": "string"},
                    "intent": {"type": "string"},
                    "language": {"type": "string"},
                    "pain_point": {"type": "string"},
                },
                "required": ["intent"],
            },
        },
        {
            "name": "get_faq_answer",
            "description": "Look up a topic in the restaurant FAQ.",
            "parameters": {"type": "object", "properties": {"topic": {"type": "string"}}, "required": ["topic"]},
        },
        {
            "name": "create_demo_cta",
            "description": "Create a personalised call-to-action for a demo.",
            "parameters": {"type": "object", "properties": {"owner_name": {"type": "string"}}, "required": ["owner_name"]},
        },
    ]

    def __init__(self) -> None:
        self.handlers = {
            "generate_whatsapp_reply": self._reply,
            "get_faq_answer": self._faq,
            "create_demo_cta": self._cta,
        }

    async def _reply(self, owner_name: str = "", restaurant_name: str = "", intent: str = "new_lead", language: str = "en", pain_point: str = "") -> dict:
        return {"reply": template_reply(owner_name, restaurant_name, intent, language, pain_point)}

    async def _faq(self, topic: str = "") -> dict:
        return {"answer": search_faq(topic) or "I'll get our team to send you the details."}

    async def _cta(self, owner_name: str = "") -> dict:
        n = f" {owner_name}" if owner_name else ""
        return {"cta": f"{n}, can I book you a 15-minute demo today? Just reply YES."}

    async def respond(
        self,
        *,
        message: str,
        owner_name: str,
        restaurant_name: str,
        city: str,
        intent: str,
        language: str,
        pain_point: str = "",
        use_hermes: bool = True,
    ) -> str:
        """Produce the WhatsApp reply text. Uses Hermes free-form when available, falls back to templates."""
        if use_hermes:
            try:
                system = (
                    f"You are AENS AI sales assistant. Reply in {language or 'en'} to a restaurant owner. "
                    "Keep it under 3 sentences, warm and concrete. End with a single clear call-to-action."
                )
                user = (
                    f"Owner: {owner_name or 'unknown'}\n"
                    f"Restaurant: {restaurant_name or 'unknown'}\n"
                    f"City: {city or 'unknown'}\n"
                    f"Intent: {intent}\n"
                    f"Pain point: {pain_point}\n"
                    f"Their message: {message}\n\n"
                    "Write the reply now."
                )
                text = await call_hermes(
                    [{"role": "system", "content": system}, {"role": "user", "content": user}],
                    temperature=0.4,
                    max_tokens=240,
                )
                if text and len(text.strip()) > 10:
                    return text.strip()
            except Exception as exc:  # noqa: BLE001
                log.warning("Responder Hermes call failed: %s — falling back to template", exc)
        return template_reply(owner_name, restaurant_name, intent, language, pain_point)
