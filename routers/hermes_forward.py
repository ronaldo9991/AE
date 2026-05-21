from __future__ import annotations

import logging
from typing import Optional

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from agents.orchestrator import OrchestratorAgent

log = logging.getLogger(__name__)
router = APIRouter(prefix="/hermes", tags=["hermes"])

_orchestrator = OrchestratorAgent()


class InboundMessage(BaseModel):
    phone: str = Field(..., description="WhatsApp number of the sender")
    message: str = Field(..., description="Message body")
    channel: str = Field(default="whatsapp")
    sender_name: Optional[str] = None


@router.post("/message")
async def hermes_message(payload: InboundMessage, request: Request):
    """Hermes Agent forwards every WhatsApp inbound to this endpoint."""
    log.info("Inbound from %s on %s: %s", payload.phone, payload.channel, payload.message[:120])
    result = await _orchestrator.handle_inbound(
        phone=payload.phone,
        message=payload.message,
        channel=payload.channel or "whatsapp",
    )
    return {"ok": True, "result": result}


@router.get("/health")
async def hermes_health():
    return {"ok": True, "service": "hermes_forward"}
