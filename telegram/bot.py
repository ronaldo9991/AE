from __future__ import annotations

import asyncio
import logging
from typing import Optional

from config import settings
from agents.orchestrator import OrchestratorAgent

log = logging.getLogger(__name__)

_orchestrator = OrchestratorAgent()
_task: Optional[asyncio.Task] = None


async def _run_polling() -> None:
    if not settings.TELEGRAM_BOT_TOKEN:
        log.info("Telegram bot disabled (no TELEGRAM_BOT_TOKEN)")
        return
    try:
        from telegram import Update  # type: ignore
        from telegram.ext import Application, MessageHandler, CommandHandler, ContextTypes, filters  # type: ignore
    except Exception as exc:  # noqa: BLE001
        log.warning("python-telegram-bot not installed: %s", exc)
        return

    async def on_start(update: "Update", _: "ContextTypes.DEFAULT_TYPE"):
        await update.message.reply_text("AENS ops bot online. I post lead cards and voice notes to this group.")

    async def on_text(update: "Update", _: "ContextTypes.DEFAULT_TYPE"):
        if not update.message or not update.message.text:
            return
        sender = update.message.from_user
        phone = str(sender.id) if sender else "0"
        text = update.message.text
        result = await _orchestrator.handle_inbound(phone=phone, message=text, channel="telegram")
        reply = (result or {}).get("reply") or ""
        if reply:
            await update.message.reply_text(reply)

    app = Application.builder().token(settings.TELEGRAM_BOT_TOKEN).build()
    app.add_handler(CommandHandler("start", on_start))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, on_text))

    log.info("Starting Telegram polling…")
    await app.initialize()
    await app.start()
    if app.updater:
        await app.updater.start_polling(drop_pending_updates=True)
    try:
        # Keep coroutine alive
        while True:
            await asyncio.sleep(3600)
    finally:
        if app.updater:
            await app.updater.stop()
        await app.stop()
        await app.shutdown()


def start_background(loop: asyncio.AbstractEventLoop) -> None:
    global _task
    if _task is not None:
        return
    _task = loop.create_task(_run_polling(), name="telegram-polling")
    log.info("Telegram polling task scheduled")


async def shutdown() -> None:
    global _task
    if _task:
        _task.cancel()
        try:
            await _task
        except (asyncio.CancelledError, Exception):  # noqa: BLE001
            pass
        _task = None
