from typing import Optional
from datetime import datetime, timezone

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.repositories.base import BaseRepository
from app.models.collections import USERS


class UserRepository(BaseRepository):
    """CRUD operations for the *users* collection."""

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        super().__init__(db, USERS)

    # ------------------------------------------------------------------
    # Lookup helpers
    # ------------------------------------------------------------------

    async def find_by_email(self, email: str) -> Optional[dict]:
        """Return the user document for *email*, or ``None``."""
        return await self.find_one({"email": email.lower().strip()})

    async def email_exists(self, email: str) -> bool:
        """Return ``True`` when *email* is already registered."""
        return await self.count({"email": email.lower().strip()}) > 0

    # ------------------------------------------------------------------
    # Creation
    # ------------------------------------------------------------------

    async def create_user(
        self,
        email: str,
        hashed_password: str,
        full_name: str,
        role: str = "viewer",
    ) -> str:
        """
        Insert a new user document and return its string ObjectId.

        The caller is responsible for passing an already-hashed password.
        """
        now = datetime.now(timezone.utc)
        doc = {
            "email": email.lower().strip(),
            "hashed_password": hashed_password,
            "full_name": full_name.strip(),
            "role": role,
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        }
        return await self.insert_one(doc)

    # ------------------------------------------------------------------
    # Updates
    # ------------------------------------------------------------------

    async def update_password(self, user_id: str, hashed_password: str) -> bool:
        """Replace the stored password hash for *user_id*."""
        return await self.update_by_id(
            user_id, {"hashed_password": hashed_password}
        )

    async def set_active(self, user_id: str, active: bool) -> bool:
        """Enable or disable a user account."""
        return await self.update_by_id(user_id, {"is_active": active})
