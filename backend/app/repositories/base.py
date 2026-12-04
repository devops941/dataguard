from typing import Any, Dict, List, Optional, Tuple
from datetime import datetime, timezone

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase


def _to_str_id(doc: Optional[dict]) -> Optional[dict]:
    """Convert ObjectId ``_id`` to string ``id`` in a returned document."""
    if doc is None:
        return None
    doc = dict(doc)
    if "_id" in doc:
        doc["id"] = str(doc.pop("_id"))
    return doc


class BaseRepository:
    """
    Generic async repository backed by Motor (async MongoDB driver).

    All public methods accept plain Python dicts as filters / documents and
    return plain Python dicts with ``_id`` normalised to the string ``id``.
    """

    def __init__(self, db: AsyncIOMotorDatabase, collection_name: str) -> None:
        self._collection = db[collection_name]

    # ------------------------------------------------------------------
    # Read helpers
    # ------------------------------------------------------------------

    async def find_one(self, filter_dict: Dict[str, Any]) -> Optional[dict]:
        """Return the first document matching *filter_dict*, or ``None``."""
        doc = await self._collection.find_one(filter_dict)
        return _to_str_id(doc)

    async def find_many(
        self,
        filter_dict: Dict[str, Any],
        skip: int = 0,
        limit: int = 50,
        sort: Optional[List[Tuple[str, int]]] = None,
    ) -> List[dict]:
        """
        Return a page of documents matching *filter_dict*.

        :param sort:  list of (field, direction) pairs, e.g. ``[("created_at", -1)]``
        """
        cursor = self._collection.find(filter_dict).skip(skip).limit(limit)
        if sort:
            cursor = cursor.sort(sort)
        docs = await cursor.to_list(length=limit)
        return [_to_str_id(d) for d in docs]

    async def count(self, filter_dict: Dict[str, Any]) -> int:
        """Return the number of documents matching *filter_dict*."""
        return await self._collection.count_documents(filter_dict)

    # ------------------------------------------------------------------
    # Write helpers
    # ------------------------------------------------------------------

    async def insert_one(self, document: Dict[str, Any]) -> str:
        """
        Insert *document* and return the new ``_id`` as a string.

        Automatically sets ``created_at`` and ``updated_at`` timestamps.
        """
        now = datetime.now(timezone.utc)
        document = dict(document)
        document.setdefault("created_at", now)
        document.setdefault("updated_at", now)
        result = await self._collection.insert_one(document)
        return str(result.inserted_id)

    async def update_one(
        self, filter_dict: Dict[str, Any], update_dict: Dict[str, Any]
    ) -> bool:
        """
        Apply *update_dict* to the first document matching *filter_dict*.

        Automatically bumps ``updated_at``.
        Returns ``True`` when at least one document was modified.
        """
        now = datetime.now(timezone.utc)
        # Support raw MongoDB update operators (e.g. $set) or plain dicts
        if any(k.startswith("$") for k in update_dict):
            update_dict.setdefault("$set", {})["updated_at"] = now
            payload = update_dict
        else:
            payload = {"$set": {**update_dict, "updated_at": now}}

        result = await self._collection.update_one(filter_dict, payload)
        return result.modified_count > 0

    async def delete_one(self, filter_dict: Dict[str, Any]) -> bool:
        """
        Delete the first document matching *filter_dict*.

        Returns ``True`` when a document was deleted.
        """
        result = await self._collection.delete_one(filter_dict)
        return result.deleted_count > 0

    # ------------------------------------------------------------------
    # Convenience helpers
    # ------------------------------------------------------------------

    async def find_by_id(self, document_id: str) -> Optional[dict]:
        """Find a document by its string ObjectId."""
        try:
            oid = ObjectId(document_id)
        except Exception:
            return None
        return await self.find_one({"_id": oid})

    async def update_by_id(self, document_id: str, update_dict: Dict[str, Any]) -> bool:
        """Update a document by its string ObjectId."""
        try:
            oid = ObjectId(document_id)
        except Exception:
            return False
        return await self.update_one({"_id": oid}, update_dict)

    async def delete_by_id(self, document_id: str) -> bool:
        """Delete a document by its string ObjectId."""
        try:
            oid = ObjectId(document_id)
        except Exception:
            return False
        return await self.delete_one({"_id": oid})
