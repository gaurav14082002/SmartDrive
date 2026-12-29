import re  # OC — used for case-insensitive location filter

from beanie import PydanticObjectId
from bson.errors import InvalidId  # OC — catch invalid ObjectId errors specifically
from fastapi import HTTPException
from models.driver import Driver

from models.driver_reviews import DriverReview  
from schemas.driver import DriverCreate, DriverUpdate, ReviewCreate 
from schemas.driver import DriverListItem  # OC — lightweight list projection without profile_embedding
from embeddings.embeddings_service import generate_embedding 


# Only these fields affect profile_embedding
EMBEDDING_FIELDS = {
    "location",
    "area",
    "experience_years",
    "base_package",
    # "description",  # OC — profile description removed; delete this line after review manually
    "languages",
    "vehicle_types",
    "comfort_preference",
}


def build_driver_embedding_text(driver: Driver | DriverCreate) -> str:
    """Build text used to generate a driver's profile embedding."""
    # OC — Description line removed from embedding text with profile description; delete this comment after review manually
    return f"""
    Driving instructor with {driver.experience_years} years
    of experience.

    Location: {driver.location}
    Area: {driver.area}
    Base package: {driver.base_package}
    Languages: {", ".join(driver.languages)}
    Vehicle types: {", ".join(driver.vehicle_types)}
    Comfort preference: {", ".join(driver.comfort_preference)}
    """


# async def list_drivers(location: str | None = None) -> dict[str, list[Driver]]:  # OC — return type updated to DriverListItem projection; delete this line after review manually
async def list_drivers(location: str | None = None) -> dict[str, list[DriverListItem]]:  # OC — list projection excludes heavy profile_embedding
    """Fetch all drivers, optionally filtered by city location."""
    # if location is None:  # OC — replaced by projection query; delete this line after review manually
    #     drivers = await Driver.find_all().to_list()  # OC — replaced; delete this line after review manually
    # else:  # OC — replaced; delete this line after review manually
    #     drivers = await Driver.find({"location": location_pattern}).to_list()  # OC — location_pattern was undefined; delete this line after review manually
    if location is None:  # OC
        drivers = await Driver.find_all(projection_model=DriverListItem).to_list()  # OC — skip profile_embedding in list response
    else:  # OC
        location_pattern = f"^{re.escape(location.strip())}$"  # OC — case-insensitive exact city match, safely escaped
        drivers = await Driver.find(  # OC
            {"location": {"$regex": location_pattern, "$options": "i"}},  # OC
            projection_model=DriverListItem,  # OC — skip profile_embedding in list response
        ).to_list()  # OC

    return {"drivers": drivers}


# async def get_driver_by_id(driver_id: str) -> Driver:  # OC — replaced by dict response that includes reviews; delete this line after review manually
async def get_driver_by_id(driver_id: str) -> dict:  # OC — driver profile response includes reviews from driver_reviews
    """Fetch a single driver by MongoDB ObjectId string."""
    try:
        object_id = PydanticObjectId(driver_id)
    # except Exception:  # OC — too broad; delete this line after review manually
    except (InvalidId, ValueError, TypeError) as err:  # OC — only catch invalid ID input
        raise HTTPException(status_code=400, detail="Invalid driver ID format") from err  # OC

    driver = await Driver.get(object_id)
    if driver is None:
        raise HTTPException(status_code=404, detail="Driver not found")

    reviews = await DriverReview.find({"driver_id": object_id}).to_list()  # OC — load separate reviews collection
    reviews.sort(key=lambda review: (review.date, str(review.id)), reverse=True)  # OC — newest reviews first
    # driver_data = driver.model_dump(mode="json", by_alias=True)  # OC — replaced to exclude profile_embedding; delete this line after review manually
    driver_data = driver.model_dump(mode="json", by_alias=True, exclude={"profile_embedding"})  # OC — profile_embedding is not needed by frontend
    driver_data["reviews"] = [  # OC — frontend profile reads driver.reviews
        {  # OC
            "id": str(review.id),  # OC
            "user_name": review.user_name,  # OC
            "rating": review.rating,  # OC
            "comment": review.comment,  # OC
            "date": review.date,  # OC
        }  # OC
        for review in reviews  # OC
    ]  # OC
    # return driver  # OC — replaced by dict with reviews; delete this line after review manually
    return driver_data  # OC — driver profile with embedded reviews, without review embeddings


async def create_driver(payload: DriverCreate) -> Driver:
    """Create a new driver profile with its Jina vector embedding and save it to MongoDB."""

    # 1. Generate profile embedding
    embedding_text = build_driver_embedding_text(payload)
    try: 
        profile_vector = await generate_embedding(embedding_text)  # OC
    except Exception as err:  # OC
        raise HTTPException(status_code=502, detail=f"Embedding service error: {err}") from err  # OC

    # 2. Prepare and save driver data
    driver_data = payload.model_dump()
    driver_data["profile_embedding"] = profile_vector

    driver = Driver(**driver_data)
    await driver.insert()

    return driver


async def update_driver(driver_id: str, payload: DriverUpdate) -> Driver:
    """Update a driver and regenerate embedding only if searchable fields change."""
    try:
        object_id = PydanticObjectId(driver_id)
    except (InvalidId, ValueError, TypeError) as err:
        raise HTTPException(status_code=400, detail="Invalid driver ID format") from err

    driver = await Driver.get(object_id)
    if driver is None:
        raise HTTPException(status_code=404, detail="Driver not found")

    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        return driver

    needs_reembed = False
    for field, new_value in updates.items():
        if new_value is not None and getattr(driver, field) != new_value:
            setattr(driver, field, new_value)
            if field in EMBEDDING_FIELDS:
                needs_reembed = True

    if needs_reembed:
        embedding_text = build_driver_embedding_text(driver)
        try:
            driver.profile_embedding = await generate_embedding(embedding_text)
        except Exception as err:
            raise HTTPException(status_code=502, detail=f"Embedding service error: {err}") from err

    await driver.save()
    return driver


async def create_driver_review(
    driver_id: str,
    payload: ReviewCreate
) -> DriverReview:
    """Save a new embedded review for a driver and recalculate the driver's average rating."""

    # 1. Validate driver ID
    try:
        object_id = PydanticObjectId(driver_id)
    # except Exception:  # OC — too broad; delete this line after review manually
    except (InvalidId, ValueError, TypeError) as err:  # OC — only catch invalid ID input
        raise HTTPException(
            status_code=400,
            detail="Invalid driver ID"
        ) from err  # OC

    # 2. Check whether driver exists
    driver = await Driver.get(object_id)

    if driver is None:
        raise HTTPException(
            status_code=404,
            detail="Driver not found"
        )

    # 3. Generate review embedding
    review_text = f"""
    Review rating: {payload.rating}/5.
    Review: {payload.comment}
    """

    # vector = await generate_embedding(review_text)  # OC — wrapped in try/except below; delete this line after review manually
    try:  # OC — return 502 when embedding provider fails
        vector = await generate_embedding(review_text)  # OC
    except Exception as err:  # OC
        raise HTTPException(status_code=502, detail=f"Embedding service error: {err}") from err  # OC

    # 4. Prepare review document
    review = DriverReview(
        driver_id=object_id,
        user_name=payload.user_name,
        rating=payload.rating,
        comment=payload.comment,
        date=payload.date,
        embedding=vector
    )

    # 5. Save review
    await review.insert()

    # 6. Keep driver rating and reviews_count in sync with the new review  # OC
    previous_count = driver.reviews_count  # OC
    previous_rating = driver.rating  # OC
    driver.reviews_count = previous_count + 1  # OC
    driver.rating = round(((previous_rating * previous_count) + payload.rating) / driver.reviews_count, 2)  # OC
    await driver.save()  # OC

    return review
