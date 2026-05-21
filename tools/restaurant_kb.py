from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Optional

log = logging.getLogger(__name__)

_FAQ_PATH = Path(__file__).resolve().parent.parent / "data" / "restaurant_faq.json"
_cache: dict[str, str] = {}


def load_faq() -> dict[str, str]:
    global _cache
    if _cache:
        return _cache
    try:
        with _FAQ_PATH.open("r", encoding="utf-8") as fh:
            _cache = json.load(fh)
    except Exception as exc:
        log.exception("Failed to load FAQ from %s: %s", _FAQ_PATH, exc)
        _cache = {}
    return _cache


def search_faq(query: str) -> Optional[str]:
    if not query:
        return None
    q = query.lower()
    faq = load_faq()

    if q in faq:
        return faq[q]

    keyword_map = {
        "price": "pricing", "cost": "pricing", "plan": "pricing",
        "zomato": "zomato_swiggy", "swiggy": "zomato_swiggy",
        "menu": "menu_management",
        "reserv": "table_reservation", "booking": "table_reservation", "table": "table_reservation",
        "tiffin": "tiffin_service",
        "cloud kitchen": "cloud_kitchen", "ghost kitchen": "cloud_kitchen",
        "language": "language_support", "tamil": "language_support", "hindi": "language_support",
        "whatsapp": "whatsapp_automation", "automat": "whatsapp_automation",
        "aens": "what_is_aens", "what is": "what_is_aens", "about": "what_is_aens",
    }
    for kw, key in keyword_map.items():
        if kw in q and key in faq:
            return faq[key]
    return None
