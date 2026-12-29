from datetime import datetime, timezone
from typing import Annotated

from beanie import Document, Indexed, PydanticObjectId
from pydantic import BaseModel, Field
from pymongo import ASCENDING, IndexModel


class ChatMessageItem(BaseModel):
    """Single message stored inside a ChatSession document."""

    role: str  # "user" or "assistant"
    content: str
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )


class ChatSession(Document):
    """MongoDB chat_sessions collection."""

    guest_id: Annotated[str | None, Indexed()] = None
    user_id: Annotated[PydanticObjectId | None, Indexed()] = None
    messages: list[ChatMessageItem] = Field(default_factory=list)

    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
    # Only set for guest sessions (now + 7 days); cleared to None on signup/login
    expires_at: datetime | None = None

    class Settings:
        name = "chat_sessions"
        indexes = [
            IndexModel(
                [("expires_at", ASCENDING)],
                expireAfterSeconds=0,
            ),
        ]
