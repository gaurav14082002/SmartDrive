from datetime import datetime, timezone
from typing import Annotated

from beanie import Document, Indexed
from pydantic import Field


class User(Document):
    """MongoDB users collection."""

    name: str
    phone_number: Annotated[str, Indexed(unique=True)]
    email: str | None = None
    password_hash: str

    location: str = ""
    area: str = ""
    role: str = "learner"
    is_active: bool = True
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    class Settings:
        name = "users"
