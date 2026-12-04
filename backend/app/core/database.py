from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.core.config import settings
from app.core.sqlite_db import SQLiteDatabase
import logging
import os
from typing import Any

logger = logging.getLogger(__name__)

client: AsyncIOMotorClient = None
_sqlite_db: SQLiteDatabase = None


def get_sqlite_path() -> str:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    return os.path.abspath(os.path.join(base_dir, "..", "..", "dataguard.db"))


async def connect_db():
    """Initialize database connection (MongoDB Atlas with automatic local SQLite fallback)."""
    global client, _sqlite_db
    try:
        client = AsyncIOMotorClient(settings.MONGODB_URI, serverSelectionTimeoutMS=3000)
        # Verify connection
        await client.admin.command("ping")
        logger.info("Successfully connected to MongoDB at %s", settings.MONGODB_URI)
    except Exception as exc:
        logger.warning(
            "MongoDB Atlas connection unavailable or at quota limit (%s). Falling back to resilient local SQLite database.",
            exc,
        )
        client = None
        _sqlite_db = SQLiteDatabase(get_sqlite_path())


async def close_db():
    """Close database connection."""
    global client
    if client:
        client.close()
        logger.info("MongoDB connection closed.")


def get_database() -> Any:
    """Return the active database instance (MongoDB or SQLite document database)."""
    global client, _sqlite_db
    if client is not None:
        try:
            return client[settings.MONGODB_DATABASE]
        except Exception as ex:
            logger.warning("MongoDB access failed: %s, switching to local SQLite database.", ex)
    
    if _sqlite_db is None:
        _sqlite_db = SQLiteDatabase(get_sqlite_path())
    return _sqlite_db
