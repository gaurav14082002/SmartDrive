from models.driver import Driver
# from models.driver_review import DriverReview  # OC — incorrect import (file is driver_reviews.py); delete this line after review manually
from models.driver_reviews import DriverReview  # OC — fixed module name
from models.user import User
from models.chat_session import ChatSession

DOCUMENT_MODELS = [
    Driver,
    DriverReview,  # OC — registered DriverReview document with Beanie
    User,
    ChatSession,
]

__all__ = ["Driver", "DriverReview", "User", "ChatSession", "DOCUMENT_MODELS"]  # OC — explicit exports
