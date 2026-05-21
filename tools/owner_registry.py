from __future__ import annotations

import os
import logging
from typing import Optional

from sqlalchemy import select, delete

from db.database import SessionLocal
from db.models import RegisteredOwner

log = logging.getLogger(__name__)

# In-memory cache so the orchestrator's hot-path stays synchronous.
registered_owners: dict[str, dict] = {}


def normalize_phone(phone: str) -> str:
    return "".join(c for c in str(phone or "") if c.isdigit())


def _parse_env_value(value: str) -> dict:
    parts = [p.strip() for p in str(value).split("|")]
    return {
        "owner_name": parts[0] if len(parts) > 0 else "",
        "restaurant_name": parts[1] if len(parts) > 1 else "",
        "city": parts[2] if len(parts) > 2 else "",
        "cuisine_type": parts[3] if len(parts) > 3 else "",
    }


def _scan_env() -> dict[str, dict]:
    out: dict[str, dict] = {}
    for key, value in os.environ.items():
        if not key.upper().startswith("OWNER_"):
            continue
        phone = normalize_phone(key.split("_", 1)[1])
        if not phone:
            continue
        out[phone] = {"phone": phone, **_parse_env_value(value)}
    return out


async def seed_from_env() -> int:
    """Insert any OWNER_* env entries that don't already exist in DB."""
    env_owners = _scan_env()
    if not env_owners:
        return 0
    inserted = 0
    async with SessionLocal() as s:
        existing = (await s.execute(select(RegisteredOwner.phone))).scalars().all()
        existing_set = set(existing)
        for phone, data in env_owners.items():
            if phone in existing_set:
                continue
            payload = {k: v for k, v in data.items() if k != "phone"}
            s.add(RegisteredOwner(phone=phone, source="env", **payload))
            inserted += 1
        if inserted:
            await s.commit()
    return inserted


async def load_registered_owners() -> dict[str, dict]:
    """Load all owners from DB into the in-memory cache. Call at startup and after every mutation."""
    global registered_owners
    async with SessionLocal() as s:
        rows = (await s.execute(select(RegisteredOwner))).scalars().all()
        registered_owners = {
            r.phone: {
                "phone": r.phone,
                "owner_name": r.owner_name,
                "restaurant_name": r.restaurant_name,
                "city": r.city,
                "cuisine_type": r.cuisine_type,
                "source": r.source,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        }
    log.info("Loaded %d registered owners from DB", len(registered_owners))
    return registered_owners


async def add_owner(
    *,
    phone: str,
    owner_name: str = "",
    restaurant_name: str = "",
    city: str = "",
    cuisine_type: str = "",
    source: str = "dashboard",
) -> dict:
    phone_n = normalize_phone(phone)
    if not phone_n:
        raise ValueError("phone is required")
    async with SessionLocal() as s:
        existing = (await s.execute(select(RegisteredOwner).where(RegisteredOwner.phone == phone_n))).scalar_one_or_none()
        if existing:
            existing.owner_name = owner_name or existing.owner_name
            existing.restaurant_name = restaurant_name or existing.restaurant_name
            existing.city = city or existing.city
            existing.cuisine_type = cuisine_type or existing.cuisine_type
            existing.source = source
        else:
            s.add(RegisteredOwner(
                phone=phone_n,
                owner_name=owner_name,
                restaurant_name=restaurant_name,
                city=city,
                cuisine_type=cuisine_type,
                source=source,
            ))
        await s.commit()
    await load_registered_owners()
    return registered_owners[phone_n]


async def remove_owner(phone: str) -> bool:
    phone_n = normalize_phone(phone)
    async with SessionLocal() as s:
        r = await s.execute(delete(RegisteredOwner).where(RegisteredOwner.phone == phone_n))
        await s.commit()
    await load_registered_owners()
    return (r.rowcount or 0) > 0


def get_owner_config(phone: str) -> Optional[dict]:
    return registered_owners.get(normalize_phone(phone))


def is_registered(phone: str) -> bool:
    return normalize_phone(phone) in registered_owners


def list_owners() -> list[dict]:
    return list(registered_owners.values())
