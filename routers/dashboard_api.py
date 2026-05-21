from __future__ import annotations

from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException

from tools import db_tool

router = APIRouter(prefix="/api", tags=["dashboard"])


def _rel_added_ms(iso: Optional[str]) -> int:
    if not iso:
        return int(datetime.utcnow().timestamp() * 1000)
    try:
        return int(datetime.fromisoformat(iso).timestamp() * 1000)
    except Exception:
        return int(datetime.utcnow().timestamp() * 1000)


def _shape_lead(o: dict) -> dict:
    intent_short = (o.get("intent") or "new").replace("_lead", "")
    phone = o.get("phone", "")
    display_phone = "+" + phone if phone and not phone.startswith("+") else phone
    return {
        "id": f"R-{abs(hash(phone)) % 10000:04d}",
        "phone": phone,
        "owner": o.get("owner_name") or "Unknown",
        "wa": display_phone,
        "restaurant": o.get("restaurant_name") or "-",
        "city": o.get("city") or "-",
        "cuisine": o.get("cuisine_type") or "",
        "first": o.get("first_message") or "",
        "preview": o.get("first_message") or "",
        "intent": intent_short,
        "status": o.get("status") or "new",
        "score": int(o.get("lead_score") or 0),
        "channel": o.get("channel") or "wa",
        "added": _rel_added_ms(o.get("updated_at") or o.get("created_at")),
        "ts": _rel_added_ms(o.get("updated_at") or o.get("created_at")),
        "language": o.get("language") or "en",
    }


@router.get("/leads")
async def get_leads(limit: int = 100):
    rows = await db_tool.list_owners(limit=limit)
    return {"leads": [_shape_lead(r) for r in rows], "count": len(rows)}


@router.get("/leads/{phone}")
async def get_lead(phone: str):
    o = await db_tool.get_owner_profile(phone)
    if not o:
        raise HTTPException(status_code=404, detail="owner not found")
    history = await db_tool.get_conversation_history(phone, last_n=50)
    traces = await db_tool.list_traces(limit=50, phone=phone)
    return {"lead": _shape_lead(o), "history": history, "traces": traces}


@router.get("/traces")
async def get_traces(limit: int = 200):
    rows = await db_tool.list_traces(limit=limit)
    # Shape into the AGENT_LOG-style entries the dashboard expects.
    log_lines = []
    for r in rows:
        ts = (r.get("created_at") or "")[11:23] or datetime.utcnow().strftime("%H:%M:%S.%f")[:-3]
        agent = (r.get("agent_name") or "").lower().split()[0] or "agent"
        msg = r.get("tool_called") or r.get("thought") or ""
        log_lines.append({"t": ts, "agent": agent, "level": r.get("level", "info"), "msg": msg[:240]})
    return {"traces": rows, "log": log_lines}


@router.get("/telegram/feed")
async def get_telegram_feed(limit: int = 20):
    rows = await db_tool.list_telegram_posts(limit=limit)
    # Add a human-friendly ago string
    now = datetime.utcnow()
    for r in rows:
        try:
            t = datetime.fromisoformat(r["created_at"])
            delta = now - t
            secs = max(1, int(delta.total_seconds()))
            if secs < 60:
                r["ago"] = f"{secs}s"
            elif secs < 3600:
                r["ago"] = f"{secs // 60}m"
            elif secs < 86400:
                r["ago"] = f"{secs // 3600}h"
            else:
                r["ago"] = f"{secs // 86400}d"
        except Exception:
            r["ago"] = "—"
    return {"posts": rows, "count": len(rows)}


@router.get("/stats")
async def get_stats():
    base = await db_tool.get_stats()
    return {
        "totalLeads": {"value": base["total_leads"], "delta": "live", "trend": "up"},
        "active": {"value": base["active_conversations"], "delta": "live", "trend": "live"},
        "autoReplies": {"value": base["auto_replies_today"], "delta": f"{base['messages_today']} msgs today", "trend": "up"},
        "hot": {"value": base["hot_leads"], "delta": "needs attn" if base["hot_leads"] else "—", "trend": "alert"},
        "raw": base,
    }


@router.get("/feed")
async def get_feed(limit: int = 20):
    rows = await db_tool.list_owners(limit=limit)
    return {"feed": [_shape_lead(r) for r in rows]}


@router.get("/trace/latest")
async def get_latest_trace():
    rows = await db_tool.list_traces(limit=30)
    if not rows:
        return {"trace": None}
    phone = rows[0]["phone"]
    same = [r for r in rows if r["phone"] == phone]
    owner = await db_tool.get_owner_profile(phone)
    return {
        "trace": {
            "id": f"trc_{rows[0]['id']:014d}",
            "phone": phone,
            "lead": f"R-{abs(hash(phone)) % 10000:04d}",
            "inbound": {
                "from": phone,
                "body": (owner or {}).get("first_message", ""),
                "channel": (owner or {}).get("channel", "wa"),
                "received_at": rows[-1].get("created_at"),
            },
            "total_ms": sum(int(r.get("duration_ms") or 0) for r in same),
            "agents": [
                {
                    "name": r["agent_name"],
                    "status": "success" if r["level"] in ("info", "tool") else r["level"],
                    "ms": int(r.get("duration_ms") or 0),
                    "thought": r.get("thought", ""),
                    "tool": r.get("tool_called", ""),
                    "input": r.get("tool_input", ""),
                    "output": r.get("tool_output", ""),
                }
                for r in same
            ],
        }
    }
