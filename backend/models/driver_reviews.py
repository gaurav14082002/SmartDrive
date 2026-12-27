
from beanie import Document, PydanticObjectId
from pydantic import Field


class DriverReview(Document):
    """MongoDB driver_reviews collection."""

    driver_id: PydanticObjectId

    user_name: str
    rating: int = Field(ge=1, le=5)
    comment: str
    date: str = ""

    # Embedding of the individual review
    embedding: list[float] | None = None

    class Settings:
        name = "driver_reviews"
