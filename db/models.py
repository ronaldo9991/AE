from __future__ import annotations

from datetime import datetime
from sqlalchemy import String, Integer, DateTime, Text, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from db.database import Base


class RestaurantOwner(Base):
    __tablename__ = "restaurant_owners"

    phone: Mapped[str] = mapped_column(String(32), primary_key=True)
    owner_name: Mapped[str] = mapped_column(String(120), default="")
    restaurant_name: Mapped[str] = mapped_column(String(160), default="")
    city: Mapped[str] = mapped_column(String(80), default="")
    cuisine_type: Mapped[str] = mapped_column(String(80), default="")
    language: Mapped[str] = mapped_column(String(8), default="en")
    lead_score: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(20), default="new")  # new|contacted|hot|converted
    intent: Mapped[str] = mapped_column(String(20), default="new")
    channel: Mapped[str] = mapped_column(String(10), default="wa")
    first_message: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    phone: Mapped[str] = mapped_column(String(32), ForeignKey("restaurant_owners.phone"), index=True)
    role: Mapped[str] = mapped_column(String(16))  # user | assistant
    content: Mapped[str] = mapped_column(Text)
    channel: Mapped[str] = mapped_column(String(16), default="whatsapp")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class AgentTrace(Base):
    __tablename__ = "agent_traces"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    phone: Mapped[str] = mapped_column(String(32), index=True)
    agent_name: Mapped[str] = mapped_column(String(64))
    thought: Mapped[str] = mapped_column(Text, default="")
    tool_called: Mapped[str] = mapped_column(String(120), default="")
    tool_input: Mapped[str] = mapped_column(Text, default="")
    tool_output: Mapped[str] = mapped_column(Text, default="")
    duration_ms: Mapped[int] = mapped_column(Integer, default=0)
    level: Mapped[str] = mapped_column(String(16), default="info")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class RegisteredOwner(Base):
    """Owners we are allowed to auto-reply to. Editable from the dashboard."""

    __tablename__ = "registered_owners"

    phone: Mapped[str] = mapped_column(String(32), primary_key=True)
    owner_name: Mapped[str] = mapped_column(String(120), default="")
    restaurant_name: Mapped[str] = mapped_column(String(160), default="")
    city: Mapped[str] = mapped_column(String(80), default="")
    cuisine_type: Mapped[str] = mapped_column(String(80), default="")
    source: Mapped[str] = mapped_column(String(20), default="dashboard")  # dashboard | env
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class TelegramPost(Base):
    __tablename__ = "telegram_posts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    phone: Mapped[str] = mapped_column(String(32), index=True)
    lead_code: Mapped[str] = mapped_column(String(32))
    owner_name: Mapped[str] = mapped_column(String(120), default="")
    restaurant_name: Mapped[str] = mapped_column(String(160), default="")
    city: Mapped[str] = mapped_column(String(80), default="")
    intent: Mapped[str] = mapped_column(String(20), default="new")
    voice_status: Mapped[str] = mapped_column(String(20), default="pending")  # pending|generating|sent|failed
    tg_message_id: Mapped[str] = mapped_column(String(64), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
