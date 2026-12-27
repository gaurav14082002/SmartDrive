
from beanie import Document
from pydantic import Field


class Driver(Document):
    """MongoDB drivers collection."""

    name: str
    location: str
    area: str = ""
    phone_number: str = ""

    experience_years: int = 0
    rating: float = 0.0
    reviews_count: int = 0

    base_package: str = ""
    # description: str = ""  # OC — profile description removed from driver model; delete this line after review manually

    comfort_preference: list[str] = Field(
        default_factory=lambda: ["ladies", "gents"]
    )

    languages: list[str] = Field(
        default_factory=lambda: ["Hindi"]
    )

    vehicle_types: list[str] = Field(
        default_factory=lambda: ["Car"]
    )

    is_active: bool = True

    # Embedding of the driver's overall profile
    profile_embedding: list[float] | None = None

    class Settings:
        name = "drivers"
