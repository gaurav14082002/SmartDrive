from fastapi import APIRouter

from controllers.driver_controller import (
    create_driver,
    create_driver_review, 
    get_driver_by_id,
    list_drivers,
    update_driver,
)
from schemas.driver import DriverCreate, DriverUpdate, ReviewCreate 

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


@router.patch("/{driver_id}")
async def update_driver_route(driver_id: str, payload: DriverUpdate):
    return await update_driver(driver_id=driver_id, payload=payload)


@router.post("/{driver_id}/reviews", status_code=201)  
async def create_driver_review_route(driver_id: str, payload: ReviewCreate):  
    return await create_driver_review(driver_id=driver_id, payload=payload)  
