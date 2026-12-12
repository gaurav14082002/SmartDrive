from beanie import Document
from pydantic import BaseModel, Field


class Review(BaseModel):
    user_name: str
    rating: int = Field(ge=1, le=5)
    comment: str
    date: str = ""


class Driver(Document):
    """MongoDB `drivers` collection document."""

    name: str
    location: str  # city
    area: str = ""
    phone_number: str = ""
    experience_years: int = 0
    rating: float = 0.0
    reviews_count: int = 0
    base_package: str = ""
    description: str = ""
    comfort_preference: list[str] = Field(default_factory=lambda: ["ladies", "gents"])
    languages: list[str] = Field(default_factory=lambda: ["Hindi"])
    vehicle_types: list[str] = Field(default_factory=lambda: ["Car"])
    reviews: list[Review] = Field(default_factory=list)
    is_active: bool = True

    class Settings:
        name = "drivers"
