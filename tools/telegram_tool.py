from __future__ import annotations

import logging
from typing import Optional

import httpx

from config import settings
from tools.voice_tool import text_to_voice_ogg, cleanup_voice_file, build_voice_script

log = logging.getLogger(__name__)

_API_BASE = "https://api.telegram.org"


def _enabled() -> bool:
    return bool(settings.TELEGRAM_BOT_TOKEN and settings.TELEGRAM_GROUP_ID)


async def send_text(chat_id: Optional[str], text: str, *, parse_mode: str = "HTML") -> Optional[dict]:
    if not settings.TELEGRAM_BOT_TOKEN:
        log.info("[telegram disabled] -> %s: %s", chat_id, text[:120])
        return None
    target = chat_id or settings.TELEGRAM_GROUP_ID
    if not target:
        return None
    url = f"{_API_BASE}/bot{settings.TELEGRAM_BOT_TOKEN}/sendMessage"
    async with httpx.AsyncClient(timeout=30) as client:
        try:
            r = await client.post(url, json={"chat_id": target, "text": text, "parse_mode": parse_mode, "disable_web_page_preview": True})
            r.raise_for_status()
            return r.json()
        except Exception as exc:  # noqa: BLE001
            log.exception("telegram send_text failed: %s", exc)
            return None


async def send_voice(chat_id: Optional[str], ogg_path: str, *, caption: str = "") -> Optional[dict]:
    if not settings.TELEGRAM_BOT_TOKEN:
        log.info("[telegram disabled] would send voice %s", ogg_path)
        return None
    target = chat_id or settings.TELEGRAM_GROUP_ID
    if not target:
        return None
    url = f"{_API_BASE}/bot{settings.TELEGRAM_BOT_TOKEN}/sendVoice"
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            with open(ogg_path, "rb") as fh:
                files = {"voice": ("lead.ogg", fh, "audio/ogg")}
                data = {"chat_id": target, "caption": caption}
                r = await client.post(url, data=data, files=files)
                r.raise_for_status()
                return r.json()
    except Exception as exc:  # noqa: BLE001
        log.exception("telegram send_voice failed: %s", exc)
        return None


def format_lead_card(
    *, phone: str, owner_name: str, restaurant_name: str, city: str, cuisine: str, intent: str, score: int, first_message: str
) -> str:
    return (
        "🍽️ <b>New Restaurant Lead</b>\n"
        "━━━━━━━━━━━━━━━\n"
        f"👤 Owner: <b>{owner_name or '—'}</b>\n"
        f"📱 WhatsApp: <code>{phone}</code>\n"
        f"🏪 Restaurant: <b>{restaurant_name or '—'}</b>\n"
        f"📍 City: {city or '—'}\n"
        f"🍴 Cuisine: {cuisine or '—'}\n"
        f"💬 Message: \"{(first_message or '').strip()[:300]}\"\n"
        f"🎯 Intent: <b>{intent}</b>\n"
        f"⭐ Lead Score: <b>{score}/10</b>\n"
        "━━━━━━━━━━━━━━━"
    )


async def post_lead_card(**kwargs) -> Optional[dict]:
    card = format_lead_card(**kwargs)
    return await send_text(None, card)


async def send_voice_summary(*, owner_name: str, restaurant_name: str, city: str, intent: str, score: int, first_message: str) -> tuple[Optional[dict], str]:
    """Generate a voice note and post it to the group. Returns (response, status)."""
    script = build_voice_script(owner_name, restaurant_name, city, intent, score, first_message)
    ogg = await text_to_voice_ogg(script)
    if not ogg:
        return None, "failed"
    try:
        res = await send_voice(None, ogg, caption=f"Voice summary · {restaurant_name}")
        status = "sent" if res else "failed"
        return res, status
    finally:
        cleanup_voice_file(ogg)


async def flag_hot_lead(*, phone: str, owner_name: str, restaurant_name: str, score: int, reason: str) -> Optional[dict]:
    text = (
        "🔥 <b>HOT LEAD ALERT</b> 🔥\n"
        f"👤 {owner_name} · {restaurant_name}\n"
        f"📱 <code>{phone}</code>\n"
        f"⭐ Score: <b>{score}/10</b>\n"
        f"📝 {reason}"
    )
    target = settings.TELEGRAM_OPERATOR_ID or settings.TELEGRAM_GROUP_ID
    return await send_text(target, text)
