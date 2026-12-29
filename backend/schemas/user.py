from datetime import datetime

from pydantic import BaseModel, Field


class UserCreate(BaseModel):
    """Request payload for registering a new user."""

    name: str
    phone_number: str
    password: str = Field(min_length=6)
    email: str | None = None
    location: str = ""
    area: str = ""


class UserLogin(BaseModel):
    """Request payload for user login."""

    phone_number: str
    password: str


class UserUpdate(BaseModel):
    """Request payload for updating user profile fields."""

    name: str | None = None
    email: str | None = None
    location: str | None = None
    area: str | None = None
    is_active: bool | None = None


class UserResponse(BaseModel):
    """Safe public user representation (excludes password_hash)."""

    id: str
    name: str
    phone_number: str
    email: str | None = None
    location: str
    area: str
    role: str
    is_active: bool
    created_at: datetime
