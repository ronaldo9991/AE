from __future__ import annotations

import os
import logging
from typing import Optional

log = logging.getLogger(__name__)

registered_owners: dict[str, dict] = {}


def _normalize_phone(phone: str) -> str:
    return "".join(c for c in str(phone) if c.isdigit())


def load_registered_owners() -> dict[str, dict]:
    """Scan os.environ for OWNER_{phone}={name}|{restaurant}|{city} entries."""
    global registered_owners
    registered_owners = {}
    for key, value in os.environ.items():
        if not key.upper().startswith("OWNER_"):
            continue
        phone = _normalize_phone(key.split("_", 1)[1])
        if not phone:
            continue
        parts = [p.strip() for p in str(value).split("|")]
        name = parts[0] if len(parts) > 0 else ""
        restaurant = parts[1] if len(parts) > 1 else ""
        city = parts[2] if len(parts) > 2 else ""
        registered_owners[phone] = {
            "phone": phone,
            "owner_name": name,
            "restaurant_name": restaurant,
            "city": city,
        }
    log.info("Loaded %d registered owners", len(registered_owners))
    return registered_owners


def get_owner_config(phone: str) -> Optional[dict]:
    return registered_owners.get(_normalize_phone(phone))


def is_registered(phone: str) -> bool:
    return _normalize_phone(phone) in registered_owners
