from models.driver import Driver
# from models.driver_review import DriverReview  # OC — incorrect import (file is driver_reviews.py); delete this line after review manually
from models.driver_reviews import DriverReview  # OC — fixed module name

DOCUMENT_MODELS = [
    Driver,
    DriverReview,  # OC — registered DriverReview document with Beanie
]

__all__ = ["Driver", "DriverReview", "DOCUMENT_MODELS"]  # OC — explicit exports
