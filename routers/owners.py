from __future__ import annotations

import logging
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from tools import owner_registry

log = logging.getLogger(__name__)
router = APIRouter(prefix="/api/owners", tags=["owners"])


class OwnerIn(BaseModel):
    phone: str = Field(..., description="WhatsApp number, digits only (e.g. 919876543210)")
    owner_name: str = ""
    restaurant_name: str = ""
    city: str = ""
    cuisine_type: str = ""


@router.get("")
async def list_owners_endpoint():
    return {"owners": owner_registry.list_owners(), "count": len(owner_registry.list_owners())}


@router.post("")
async def add_owner_endpoint(payload: OwnerIn):
    try:
        owner = await owner_registry.add_owner(
            phone=payload.phone,
            owner_name=payload.owner_name.strip(),
            restaurant_name=payload.restaurant_name.strip(),
            city=payload.city.strip(),
            cuisine_type=payload.cuisine_type.strip(),
            source="dashboard",
        )
        log.info("Owner added via dashboard: %s (%s)", owner["phone"], owner.get("owner_name"))
        return {"ok": True, "owner": owner}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.delete("/{phone}")
async def delete_owner_endpoint(phone: str):
    removed = await owner_registry.remove_owner(phone)
    if not removed:
        raise HTTPException(status_code=404, detail="owner not found")
    return {"ok": True}
