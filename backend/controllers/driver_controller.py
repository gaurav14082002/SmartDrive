from beanie import PydanticObjectId
from fastapi import HTTPException

from models.driver import Driver
from schemas.driver import DriverCreate


async def list_drivers(location: str | None = None) -> dict[str, list[Driver]]:
    """Fetch all drivers, optionally filtered by city location."""
    if location is None:
        drivers = await Driver.find_all().to_list()
    else:
        drivers = await Driver.find(Driver.location == location).to_list()

    return {"drivers": drivers}


async def get_driver_by_id(driver_id: str) -> Driver:
    """Fetch a single driver by MongoDB ObjectId string."""
    try:
        object_id = PydanticObjectId(driver_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid driver ID format")

    driver = await Driver.get(object_id)
    if driver is None:
        raise HTTPException(status_code=404, detail="Driver not found")

    return driver


async def create_driver(payload: DriverCreate) -> Driver:
    """Create and persist a new driver document."""
    driver = Driver(**payload.model_dump())
    await driver.insert()
    return driver
