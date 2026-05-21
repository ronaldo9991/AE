from __future__ import annotations

import re
from agents.base_agent import HermesAgent


HOT_KEYWORDS = (
    "urgent", "asap", "buy", "purchase", "ready", "demo now", "call me", "interested",
    "signup", "sign up", "subscribe", "yes", "send link", "want", "need", "today",
    "tomorrow", "100 covers", "200 messages", "lots of orders",
)
SUPPORT_KEYWORDS = ("how", "what", "menu", "pdf", "send me", "explain", "integrat", "difference", "support", "help")
SPAM_KEYWORDS = ("loan", "crypto", "bitcoin", "casino", "porn")

LANGS = {
    "ta": r"[஀-௿]",
    "hi": r"[ऀ-ॿ]",
    "te": r"[ఀ-౿]",
}


def heuristic_classify(text: str) -> tuple[str, float]:
    t = (text or "").lower()
    if any(k in t for k in SPAM_KEYWORDS):
        return "spam", 0.9
    if any(k in t for k in HOT_KEYWORDS):
        return "hot_lead", 0.85
    if any(k in t for k in SUPPORT_KEYWORDS):
        return "support", 0.7
    return "new_lead", 0.6


def heuristic_language(text: str) -> str:
    for code, pattern in LANGS.items():
        if re.search(pattern, text or ""):
            return code
    return "en"


def heuristic_extract(text: str) -> dict:
    t = text or ""
    info: dict = {"owner_name": "", "restaurant_name": "", "city": "", "cuisine_type": "", "pain_point": ""}
    # Heuristic: capitalised words after "I am" / "from" / "owner of"
    m = re.search(r"(?:I am|I'm|This is|name is)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)", t)
    if m:
        info["owner_name"] = m.group(1)
    m = re.search(r"(?:from|run|own|at)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,3})", t)
    if m:
        info["restaurant_name"] = m.group(1)
    for c in ("Chennai", "Coimbatore", "Bangalore", "Mumbai", "Delhi", "Madurai", "Hyderabad", "Pune", "Kolkata"):
        if c.lower() in t.lower():
            info["city"] = c
            break
    for cuisine in ("biryani", "dosa", "tiffin", "chinese", "north indian", "south indian", "mughlai", "kebab", "pizza"):
        if cuisine in t.lower():
            info["cuisine_type"] = cuisine.title()
            break
    return info


def heuristic_score(text: str, context: dict | None = None) -> tuple[int, str]:
    intent, conf = heuristic_classify(text)
    base = {"hot_lead": 9, "new_lead": 6, "support": 5, "spam": 1}.get(intent, 5)
    if context and context.get("is_registered"):
        base = min(10, base + 1)
    if any(k in (text or "").lower() for k in ("100 covers", "200 covers", "multiple outlets", "chain", "franchise")):
        base = min(10, base + 1)
    return base, f"intent={intent} confidence={conf:.2f}"


class RestaurantTriageAgent(HermesAgent):
    name = "Triage"
    role_description = (
        "You are an AI that triages messages from Indian restaurant owners. "
        "You understand the Indian restaurant market: Zomato, Swiggy, ONDC, UPI payments, "
        "tiffin services, cloud kitchens, dhabas, QSR chains. "
        "Your only job is to classify intent, extract restaurant info, detect language, "
        "and score lead quality using the provided tools."
    )

    tools = [
        {
            "name": "classify_intent",
            "description": "Classify the message intent. Returns one of: new_lead, existing_owner, support, hot_lead, spam.",
            "parameters": {"type": "object", "properties": {"message": {"type": "string"}}, "required": ["message"]},
        },
        {
            "name": "extract_restaurant_info",
            "description": "Extract owner_name, restaurant_name, city, cuisine_type, pain_point from the message.",
            "parameters": {"type": "object", "properties": {"message": {"type": "string"}}, "required": ["message"]},
        },
        {
            "name": "detect_language",
            "description": "Detect message language: en | ta | hi | te | mixed.",
            "parameters": {"type": "object", "properties": {"message": {"type": "string"}}, "required": ["message"]},
        },
        {
            "name": "score_lead_quality",
            "description": "Score lead 1-10 with reasoning.",
            "parameters": {"type": "object", "properties": {"message": {"type": "string"}}, "required": ["message"]},
        },
    ]

    def __init__(self) -> None:
        self.handlers = {
            "classify_intent": self._classify,
            "extract_restaurant_info": self._extract,
            "detect_language": self._detect,
            "score_lead_quality": self._score,
        }

    async def _classify(self, message: str = "") -> dict:
        intent, conf = heuristic_classify(message)
        return {"intent": intent, "confidence": conf}

    async def _extract(self, message: str = "") -> dict:
        return heuristic_extract(message)

    async def _detect(self, message: str = "") -> dict:
        return {"language": heuristic_language(message)}

    async def _score(self, message: str = "", context: dict | None = None) -> dict:
        score, reason = heuristic_score(message, context)
        return {"score": score, "reason": reason}

    async def triage(self, message: str, context: dict | None = None) -> dict:
        """Direct heuristic triage — fast path without Hermes round-trips."""
        intent, conf = heuristic_classify(message)
        info = heuristic_extract(message)
        lang = heuristic_language(message)
        score, reason = heuristic_score(message, context)
        return {
            "intent": intent,
            "confidence": conf,
            "language": lang,
            "score": score,
            "reason": reason,
            **info,
        }
