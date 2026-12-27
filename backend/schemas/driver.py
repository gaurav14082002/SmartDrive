from pydantic import BaseModel, Field
from pydantic import ConfigDict  # OC — for populate_by_name on DriverListItem
from beanie import PydanticObjectId  # OC — for _id field in DriverListItem

# from models.driver import Review  # OC — Review model no longer exists (reviews moved to models/driver_reviews.py); delete this line after review manually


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
    # description: str = ""  # OC — profile description removed from create schema; delete this line after review manually
    comfort_preference: list[str] = Field(default_factory=lambda: ["ladies", "gents"])
    languages: list[str] = Field(default_factory=lambda: ["Hindi"])
    vehicle_types: list[str] = Field(default_factory=lambda: ["Car"])
    # reviews: list[Review] = Field(default_factory=list)  # OC — reviews are stored in DriverReview collection, not embedded in Driver; delete this line after review manually
    is_active: bool = True


class DriverUpdate(BaseModel):
    """Request payload for updating a driving instructor (all fields optional)."""

    name: str | None = None
    location: str | None = None
    area: str | None = None
    phone_number: str | None = None
    experience_years: int | None = None
    base_package: str | None = None
    # description: str | None = None  # OC — profile description removed from update schema; delete this line after review manually
    comfort_preference: list[str] | None = None
    languages: list[str] | None = None
    vehicle_types: list[str] | None = None
    is_active: bool | None = None


class ReviewCreate(BaseModel):  # OC — missing request payload for creating a review
    """Request payload for creating a driver review."""  # OC

    user_name: str  # OC
    rating: int = Field(ge=1, le=5)  # OC — matches DriverReview.rating validation
    comment: str  # OC
    date: str = ""  # OC


class DriverListItem(BaseModel):  # OC — lightweight list projection without profile_embedding
    """Driver fields returned by the list endpoint (embedding excluded)."""  # OC

    model_config = ConfigDict(populate_by_name=True)  # OC — accept both _id and id

    id: PydanticObjectId = Field(alias="_id")  # OC — match MongoDB _id in API response
    name: str  # OC
    location: str  # OC
    area: str = ""  # OC
    phone_number: str = ""  # OC
    experience_years: int = 0  # OC
    rating: float = 0.0  # OC
    reviews_count: int = 0  # OC
    base_package: str = ""  # OC
    # description: str = ""  # OC — profile description removed from list projection; delete this line after review manually
    comfort_preference: list[str] = Field(default_factory=lambda: ["ladies", "gents"])  # OC
    languages: list[str] = Field(default_factory=lambda: ["Hindi"])  # OC
    vehicle_types: list[str] = Field(default_factory=lambda: ["Car"])  # OC
    is_active: bool = True  # OC
