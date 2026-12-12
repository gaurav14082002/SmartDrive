from models.driver import Driver, Review

# Register every Beanie Document collection here so database.py stays minimal.
DOCUMENT_MODELS = [Driver]

__all__ = ["Driver", "Review", "DOCUMENT_MODELS"]
