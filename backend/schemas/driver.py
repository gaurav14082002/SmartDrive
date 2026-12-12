from pydantic import BaseModel, Field

from models.driver import Review


class DriverCreate(BaseModel):
    """Request payload for creating a driving instructor."""

    name: str
    location: str  # city (e.g. Faridabad, Gurgaon, Jaipur)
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
