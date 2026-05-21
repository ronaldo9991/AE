from __future__ import annotations

import asyncio
import logging
import re
import uuid
from pathlib import Path
from typing import Optional

log = logging.getLogger(__name__)

_TEMP_DIR = Path(__file__).resolve().parent.parent / "voice" / "temp"
_TEMP_DIR.mkdir(parents=True, exist_ok=True)

_EMOJI_RE = re.compile(
    "[\U0001F300-\U0001FAFF\U0001F600-\U0001F64F\U0001F900-\U0001F9FF☀-➿]+",
    flags=re.UNICODE,
)


def _clean_text(text: str, max_len: int = 300) -> str:
    txt = _EMOJI_RE.sub("", text or "")
    txt = re.sub(r"[─-▟]+", " ", txt)  # box-drawing
    txt = re.sub(r"\s+", " ", txt).strip()
    if len(txt) > max_len:
        txt = txt[:max_len].rsplit(" ", 1)[0] + "…"
    return txt or "New restaurant lead."


def _detect_lang(text: str) -> str:
    if re.search(r"[஀-௿]", text):
        return "ta"
    if re.search(r"[ऀ-ॿ]", text):
        return "hi"
    if re.search(r"[ఀ-౿]", text):
        return "te"
    return "en"


async def text_to_voice_ogg(text: str, lang: Optional[str] = None) -> Optional[str]:
    """Synthesize an OGG/Opus voice note for Telegram. Returns the file path or None on failure."""
    try:
        from gtts import gTTS
        from pydub import AudioSegment
        from pydub.utils import which
    except Exception as exc:  # noqa: BLE001
        log.warning("Voice synthesis disabled (gTTS/pydub not installed): %s", exc)
        return None

    if not which("ffmpeg"):
        log.info("Voice synthesis skipped: ffmpeg not found in PATH")
        return None

    cleaned = _clean_text(text)
    language = lang or _detect_lang(cleaned)

    def _synth_blocking() -> str:
        uid = uuid.uuid4().hex
        mp3_path = _TEMP_DIR / f"{uid}.mp3"
        ogg_path = _TEMP_DIR / f"{uid}.ogg"
        try:
            gTTS(text=cleaned, lang=language).save(str(mp3_path))
            audio = AudioSegment.from_mp3(str(mp3_path))
            audio.export(str(ogg_path), format="ogg", codec="libopus", bitrate="48k")
            return str(ogg_path)
        finally:
            try:
                mp3_path.unlink(missing_ok=True)
            except Exception:
                pass

    try:
        return await asyncio.to_thread(_synth_blocking)
    except Exception as exc:  # noqa: BLE001
        log.exception("text_to_voice_ogg failed: %s", exc)
        return None


def cleanup_voice_file(path: str) -> None:
    try:
        Path(path).unlink(missing_ok=True)
    except Exception:
        pass


def build_voice_script(owner_name: str, restaurant_name: str, city: str, intent: str, score: int, first_message: str) -> str:
    msg = (first_message or "").strip()
    if len(msg) > 120:
        msg = msg[:120].rsplit(" ", 1)[0] + "…"
    intent_label = {"hot": "hot lead", "new": "new lead", "support": "support", "spam": "spam"}.get(intent, intent or "new lead")
    return (
        f"New restaurant lead. {owner_name} from {restaurant_name} in {city}. "
        f"Intent: {intent_label}. Lead score: {score} out of 10. "
        f"Their message was: {msg}"
    )
