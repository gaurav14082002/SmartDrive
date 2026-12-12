from fastapi import APIRouter

from controllers.driver_controller import (
    create_driver,
    get_driver_by_id,
    list_drivers,
)
from schemas.driver import DriverCreate

router = APIRouter(prefix="/drivers", tags=["Drivers"])


@router.get("")
async def get_drivers_route(location: str | None = None):
    return await list_drivers(location=location)


@router.get("/{driver_id}")
async def get_driver_route(driver_id: str):
    return await get_driver_by_id(driver_id=driver_id)


@router.post("", status_code=201)
async def create_driver_route(payload: DriverCreate):
    return await create_driver(payload=payload)
