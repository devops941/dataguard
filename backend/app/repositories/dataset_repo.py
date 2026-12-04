from typing import List, Optional, Tuple
from datetime import datetime, timezone

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.repositories.base import BaseRepository, _to_str_id
from app.models.collections import DATASETS, DATASET_VERSIONS


class DatasetRepository(BaseRepository):
    """CRUD operations for datasets and their versions."""

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        super().__init__(db, DATASETS)
        self._versions = db[DATASET_VERSIONS]

    # ------------------------------------------------------------------
    # Dataset queries
    # ------------------------------------------------------------------

    async def list_by_workspace(
        self,
        workspace_id: str,
        skip: int = 0,
        limit: int = 50,
        search: Optional[str] = None,
        status_filter: Optional[str] = None,
    ) -> Tuple[List[dict], int]:
        """
        Return (items, total) for active datasets in *workspace_id*.
        Supports optional name search and status filter.
        """
        import re
        filt: dict = {"workspace_id": workspace_id, "is_active": True}
        if search:
            filt["name"] = {"$regex": re.escape(search), "$options": "i"}
        if status_filter:
            filt["status"] = status_filter
        total = await self.count(filt)
        items = await self.find_many(filt, skip=skip, limit=limit, sort=[("created_at", -1)])
        return items, total

    async def get_by_id(self, dataset_id: str) -> Optional[dict]:
        """Return a dataset by string ObjectId."""
        return await self.find_by_id(dataset_id)

    async def soft_delete(self, dataset_id: str) -> bool:
        """Mark dataset as inactive (soft delete)."""
        return await self.update_by_id(dataset_id, {"is_active": False})

    # ------------------------------------------------------------------
    # Dataset creation
    # ------------------------------------------------------------------

    async def create_dataset(
        self,
        name: str,
        workspace_id: str,
        created_by: str,
        file_name: str,
        file_type: str,
        file_size: int,
        checksum: str,
        storage_key: str,
        row_count: Optional[int] = None,
        column_count: Optional[int] = None,
        columns: Optional[List[str]] = None,
        description: Optional[str] = None,
        tags: Optional[List[str]] = None,
    ) -> str:
        """Insert a new dataset document and return its string ObjectId."""
        now = datetime.now(timezone.utc)
        doc = {
            "name": name,
            "description": description or "",
            "workspace_id": workspace_id,
            "created_by": created_by,
            "file_name": file_name,
            "file_type": file_type,
            "file_size": file_size,
            "checksum": checksum,
            "storage_key": storage_key,
            "row_count": row_count,
            "column_count": column_count,
            "columns": columns or [],
            "latest_version": 1,
            "tags": tags or [],
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        }
        return await self.insert_one(doc)

    # ------------------------------------------------------------------
    # Version helpers
    # ------------------------------------------------------------------

    async def create_version(
        self,
        dataset_id: str,
        version_number: int,
        file_path: str,
        file_size: int,
        checksum: str,
        created_by: str,
        row_count: Optional[int] = None,
        column_count: Optional[int] = None,
    ) -> str:
        """Insert a dataset version document and return its ObjectId string."""
        now = datetime.now(timezone.utc)
        doc = {
            "dataset_id": dataset_id,
            "version_number": version_number,
            "file_path": file_path,
            "file_size": file_size,
            "checksum": checksum,
            "created_by": created_by,
            "row_count": row_count,
            "column_count": column_count,
            "created_at": now,
            "updated_at": now,
        }
        result = await self._versions.insert_one(doc)
        return str(result.inserted_id)

    async def get_with_version(self, dataset_id: str) -> Optional[dict]:
        """
        Return the dataset document enriched with its latest version details.
        """
        dataset = await self.find_by_id(dataset_id)
        if not dataset:
            return None

        version = _to_str_id(
            await self._versions.find_one(
                {"dataset_id": dataset_id},
                sort=[("version_number", -1)],
            )
        )
        if version:
            dataset["version"] = version
        return dataset

    async def list_versions(self, dataset_id: str) -> List[dict]:
        """Return all versions for *dataset_id* ordered newest-first."""
        cursor = self._versions.find(
            {"dataset_id": dataset_id},
        ).sort("version_number", -1)
        docs = await cursor.to_list(length=200)
        return [_to_str_id(d) for d in docs]
