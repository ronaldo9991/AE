from __future__ import annotations

import json
import logging
from datetime import datetime, timedelta
from typing import Optional

from sqlalchemy import select, desc, func

from db.database import SessionLocal
from db.models import RestaurantOwner, Message, AgentTrace, TelegramPost

log = logging.getLogger(__name__)


async def save_message(phone: str, role: str, content: str, channel: str = "whatsapp") -> int:
    async with SessionLocal() as s:
        m = Message(phone=phone, role=role, content=content, channel=channel)
        s.add(m)
        await s.commit()
        await s.refresh(m)
        return m.id


async def get_conversation_history(phone: str, last_n: int = 10) -> list[dict]:
    async with SessionLocal() as s:
        q = (
            select(Message)
            .where(Message.phone == phone)
            .order_by(desc(Message.created_at))
            .limit(last_n)
        )
        rows = (await s.execute(q)).scalars().all()
        return [
            {
                "id": r.id,
                "phone": r.phone,
                "role": r.role,
                "content": r.content,
                "channel": r.channel,
                "created_at": r.created_at.isoformat(),
            }
            for r in reversed(rows)
        ]


async def upsert_owner_profile(
    phone: str,
    *,
    owner_name: Optional[str] = None,
    restaurant_name: Optional[str] = None,
    city: Optional[str] = None,
    cuisine_type: Optional[str] = None,
    language: Optional[str] = None,
    lead_score: Optional[int] = None,
    status: Optional[str] = None,
    intent: Optional[str] = None,
    channel: Optional[str] = None,
    first_message: Optional[str] = None,
) -> dict:
    async with SessionLocal() as s:
        existing = (await s.execute(select(RestaurantOwner).where(RestaurantOwner.phone == phone))).scalar_one_or_none()
        if existing is None:
            existing = RestaurantOwner(phone=phone)
            s.add(existing)
        for field, value in {
            "owner_name": owner_name,
            "restaurant_name": restaurant_name,
            "city": city,
            "cuisine_type": cuisine_type,
            "language": language,
            "lead_score": lead_score,
            "status": status,
            "intent": intent,
            "channel": channel,
            "first_message": first_message,
        }.items():
            if value is not None and value != "":
                setattr(existing, field, value)
        existing.updated_at = datetime.utcnow()
        await s.commit()
        await s.refresh(existing)
        return _owner_to_dict(existing)


async def get_owner_profile(phone: str) -> Optional[dict]:
    async with SessionLocal() as s:
        row = (await s.execute(select(RestaurantOwner).where(RestaurantOwner.phone == phone))).scalar_one_or_none()
        return _owner_to_dict(row) if row else None


async def check_is_known_owner(phone: str) -> bool:
    return (await get_owner_profile(phone)) is not None


async def list_owners(limit: int = 200) -> list[dict]:
    async with SessionLocal() as s:
        q = select(RestaurantOwner).order_by(desc(RestaurantOwner.updated_at)).limit(limit)
        rows = (await s.execute(q)).scalars().all()
        return [_owner_to_dict(r) for r in rows]


async def save_trace(
    phone: str,
    agent_name: str,
    *,
    thought: str = "",
    tool_called: str = "",
    tool_input: dict | str = "",
    tool_output: dict | str = "",
    duration_ms: int = 0,
    level: str = "info",
) -> int:
    async with SessionLocal() as s:
        t = AgentTrace(
            phone=phone,
            agent_name=agent_name,
            thought=thought,
            tool_called=tool_called,
            tool_input=tool_input if isinstance(tool_input, str) else json.dumps(tool_input, default=str),
            tool_output=tool_output if isinstance(tool_output, str) else json.dumps(tool_output, default=str),
            duration_ms=duration_ms,
            level=level,
        )
        s.add(t)
        await s.commit()
        await s.refresh(t)
        return t.id


async def list_traces(limit: int = 200, phone: Optional[str] = None) -> list[dict]:
    async with SessionLocal() as s:
        q = select(AgentTrace).order_by(desc(AgentTrace.created_at)).limit(limit)
        if phone:
            q = q.where(AgentTrace.phone == phone)
        rows = (await s.execute(q)).scalars().all()
        return [_trace_to_dict(r) for r in rows]


async def save_telegram_post(
    *,
    phone: str,
    lead_code: str,
    owner_name: str,
    restaurant_name: str,
    city: str,
    intent: str,
    voice_status: str = "pending",
    tg_message_id: str = "",
) -> int:
    async with SessionLocal() as s:
        p = TelegramPost(
            phone=phone,
            lead_code=lead_code,
            owner_name=owner_name,
            restaurant_name=restaurant_name,
            city=city,
            intent=intent,
            voice_status=voice_status,
            tg_message_id=tg_message_id,
        )
        s.add(p)
        await s.commit()
        await s.refresh(p)
        return p.id


async def update_telegram_voice_status(post_id: int, status: str) -> None:
    async with SessionLocal() as s:
        row = (await s.execute(select(TelegramPost).where(TelegramPost.id == post_id))).scalar_one_or_none()
        if row:
            row.voice_status = status
            await s.commit()


async def list_telegram_posts(limit: int = 20) -> list[dict]:
    async with SessionLocal() as s:
        q = select(TelegramPost).order_by(desc(TelegramPost.created_at)).limit(limit)
        rows = (await s.execute(q)).scalars().all()
        return [
            {
                "id": f"tg-{r.id:04d}",
                "lead": r.lead_code,
                "phone": r.phone,
                "owner": r.owner_name,
                "restaurant": r.restaurant_name,
                "city": r.city,
                "intent": r.intent,
                "voice": r.voice_status,
                "created_at": r.created_at.isoformat(),
                "tg_message_id": r.tg_message_id,
            }
            for r in rows
        ]


async def get_stats() -> dict:
    async with SessionLocal() as s:
        total_leads = (await s.execute(select(func.count(RestaurantOwner.phone)))).scalar_one() or 0
        hot = (await s.execute(select(func.count(RestaurantOwner.phone)).where(RestaurantOwner.intent == "hot"))).scalar_one() or 0
        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        today_msgs = (await s.execute(select(func.count(Message.id)).where(Message.created_at >= today_start))).scalar_one() or 0
        today_replies = (
            await s.execute(
                select(func.count(Message.id))
                .where(Message.created_at >= today_start)
                .where(Message.role == "assistant")
            )
        ).scalar_one() or 0
        # active = owners updated in last hour
        active_cutoff = datetime.utcnow() - timedelta(hours=1)
        active = (await s.execute(select(func.count(RestaurantOwner.phone)).where(RestaurantOwner.updated_at >= active_cutoff))).scalar_one() or 0
        distinct_numbers = total_leads
        return {
            "total_leads": int(total_leads),
            "hot_leads": int(hot),
            "active_conversations": int(active),
            "auto_replies_today": int(today_replies),
            "messages_today": int(today_msgs),
            "distinct_numbers": int(distinct_numbers),
        }


def _owner_to_dict(o: RestaurantOwner) -> dict:
    if o is None:
        return {}
    return {
        "phone": o.phone,
        "owner_name": o.owner_name,
        "restaurant_name": o.restaurant_name,
        "city": o.city,
        "cuisine_type": o.cuisine_type,
        "language": o.language,
        "lead_score": int(o.lead_score or 0),
        "status": o.status,
        "intent": o.intent,
        "channel": o.channel,
        "first_message": o.first_message,
        "created_at": o.created_at.isoformat() if o.created_at else None,
        "updated_at": o.updated_at.isoformat() if o.updated_at else None,
    }


def _trace_to_dict(t: AgentTrace) -> dict:
    return {
        "id": t.id,
        "phone": t.phone,
        "agent_name": t.agent_name,
        "thought": t.thought,
        "tool_called": t.tool_called,
        "tool_input": t.tool_input,
        "tool_output": t.tool_output,
        "duration_ms": int(t.duration_ms or 0),
        "level": t.level,
        "created_at": t.created_at.isoformat() if t.created_at else None,
    }
