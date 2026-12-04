"""
DataGuard – Resilient Local SQLite Document Database.
Provides a persistent, async MongoDB/Motor compatible document database
backed by SQLite. Enables full offline operation, zero external dependencies,
and rock-solid reliability for local development, tests, and air-gapped environments.
"""

from __future__ import annotations

import asyncio
import datetime
import json
import logging
import os
import re
import sqlite3
import uuid
from typing import Any, Dict, List, Optional, Tuple

logger = logging.getLogger(__name__)


def _json_serial(obj: Any) -> Any:
    """JSON serializer for objects not serializable by default json code."""
    if isinstance(obj, (datetime.datetime, datetime.date)):
        return obj.isoformat()
    if isinstance(obj, uuid.UUID):
        return str(obj)
    if hasattr(obj, "__str__"):
        return str(obj)
    raise TypeError(f"Type {type(obj)} not serializable")


def _match_filter(doc: dict, filter_dict: dict) -> bool:
    """Match a document against MongoDB-style query filters."""
    if not filter_dict:
        return True

    for k, v in filter_dict.items():
        if k == "$or" and isinstance(v, list):
            if not any(_match_filter(doc, sub) for sub in v):
                return False
            continue
        if k == "$and" and isinstance(v, list):
            if not all(_match_filter(doc, sub) for sub in v):
                return False
            continue

        doc_val = doc.get(k)
        if isinstance(v, dict):
            # Check operators
            for op, op_val in v.items():
                if op == "$regex":
                    flags = 0
                    if v.get("$options") and "i" in v.get("$options"):
                        flags = re.IGNORECASE
                    pattern = str(op_val)
                    if not re.search(pattern, str(doc_val or ""), flags=flags):
                        return False
                elif op == "$options":
                    continue
                elif op == "$in":
                    if doc_val not in op_val:
                        return False
                elif op == "$nin":
                    if doc_val in op_val:
                        return False
                elif op == "$gt":
                    if doc_val is None or not (doc_val > op_val):
                        return False
                elif op == "$gte":
                    if doc_val is None or not (doc_val >= op_val):
                        return False
                elif op == "$lt":
                    if doc_val is None or not (doc_val < op_val):
                        return False
                elif op == "$lte":
                    if doc_val is None or not (doc_val <= op_val):
                        return False
                elif op == "$ne":
                    if doc_val == op_val:
                        return False
                elif op == "$exists":
                    exists = k in doc
                    if bool(op_val) != exists:
                        return False
        else:
            if doc_val != v:
                return False
    return True


class InsertResult:
    def __init__(self, inserted_id: str):
        self.inserted_id = inserted_id


class UpdateResult:
    def __init__(self, modified_count: int, matched_count: int = 1):
        self.modified_count = modified_count
        self.matched_count = matched_count


class DeleteResult:
    def __init__(self, deleted_count: int):
        self.deleted_count = deleted_count


class SQLiteCursor:
    """Async cursor mimicking Motor's cursor interface."""

    def __init__(self, docs: List[dict]):
        self._docs = docs
        self._skip = 0
        self._limit: Optional[int] = None
        self._sort_keys: Optional[List[Tuple[str, int]]] = None

    def skip(self, n: int) -> "SQLiteCursor":
        self._skip = n
        return self

    def limit(self, n: int) -> "SQLiteCursor":
        self._limit = n
        return self

    def sort(self, sort_spec: Any) -> "SQLiteCursor":
        if isinstance(sort_spec, list):
            self._sort_keys = sort_spec
        elif isinstance(sort_spec, tuple):
            self._sort_keys = [sort_spec]
        elif isinstance(sort_spec, str):
            self._sort_keys = [(sort_spec, 1)]
        return self

    async def to_list(self, length: Optional[int] = None) -> List[dict]:
        res = list(self._docs)
        if self._sort_keys:
            for key, direction in reversed(self._sort_keys):
                res.sort(
                    key=lambda d: (d.get(key) is None, d.get(key)),
                    reverse=(direction == -1),
                )
        res = res[self._skip:]
        lim = length if length is not None else self._limit
        if lim is not None:
            res = res[:lim]
        return res

    def __aiter__(self):
        self._iter_data = None
        self._idx = 0
        return self

    async def __anext__(self):
        if self._iter_data is None:
            self._iter_data = await self.to_list()
        if self._idx < len(self._iter_data):
            val = self._iter_data[self._idx]
            self._idx += 1
            return val
        raise StopAsyncIteration


class SQLiteCollection:
    """Collection interface backed by an SQLite table."""

    def __init__(self, db_path: str, name: str):
        self.db_path = db_path
        self.name = name
        self._init_table()

    def _get_connection(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=30.0)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_table(self):
        with self._get_connection() as conn:
            conn.execute(
                f"""
                CREATE TABLE IF NOT EXISTS "{self.name}" (
                    id TEXT PRIMARY KEY,
                    data TEXT NOT NULL,
                    created_at TEXT,
                    updated_at TEXT
                )
                """
            )
            conn.commit()

    def _fetch_all_docs(self) -> List[dict]:
        with self._get_connection() as conn:
            rows = conn.execute(f'SELECT id, data FROM "{self.name}"').fetchall()
            docs = []
            for row in rows:
                try:
                    d = json.loads(row["data"])
                    d["_id"] = row["id"]
                    docs.append(d)
                except Exception:
                    pass
            return docs

    async def find_one(self, filter_dict: Optional[dict] = None) -> Optional[dict]:
        filter_dict = filter_dict or {}
        docs = await asyncio.to_thread(self._fetch_all_docs)
        for d in docs:
            if _match_filter(d, filter_dict):
                return d
        return None

    def find(self, filter_dict: Optional[dict] = None) -> SQLiteCursor:
        filter_dict = filter_dict or {}
        docs = self._fetch_all_docs()
        matched = [d for d in docs if _match_filter(d, filter_dict)]
        return SQLiteCursor(matched)

    async def count_documents(self, filter_dict: Optional[dict] = None) -> int:
        filter_dict = filter_dict or {}
        docs = await asyncio.to_thread(self._fetch_all_docs)
        count = sum(1 for d in docs if _match_filter(d, filter_dict))
        return count

    async def insert_one(self, document: dict) -> InsertResult:
        doc = dict(document)
        doc_id = str(doc.get("_id") or doc.get("id") or uuid.uuid4().hex[:24])
        doc["_id"] = doc_id
        now_str = datetime.datetime.now(datetime.timezone.utc).isoformat()
        if "created_at" in doc and isinstance(doc["created_at"], (datetime.datetime, datetime.date)):
            doc["created_at"] = doc["created_at"].isoformat()
        else:
            doc.setdefault("created_at", now_str)

        if "updated_at" in doc and isinstance(doc["updated_at"], (datetime.datetime, datetime.date)):
            doc["updated_at"] = doc["updated_at"].isoformat()
        else:
            doc.setdefault("updated_at", now_str)

        data_json = json.dumps(doc, default=_json_serial)

        def _do_insert():
            with self._get_connection() as conn:
                conn.execute(
                    f'INSERT OR REPLACE INTO "{self.name}" (id, data, created_at, updated_at) VALUES (?, ?, ?, ?)',
                    (doc_id, data_json, doc.get("created_at"), doc.get("updated_at")),
                )
                conn.commit()

        await asyncio.to_thread(_do_insert)
        return InsertResult(doc_id)

    async def insert_many(self, documents: List[dict]):
        for d in documents:
            await self.insert_one(d)

    async def update_one(self, filter_dict: dict, update_dict: dict) -> UpdateResult:
        target = await self.find_one(filter_dict)
        if not target:
            return UpdateResult(modified_count=0, matched_count=0)

        # Apply update
        doc_id = target["_id"]
        now_str = datetime.datetime.now(datetime.timezone.utc).isoformat()

        if any(k.startswith("$") for k in update_dict):
            # MongoDB operator mode
            if "$set" in update_dict:
                for k, v in update_dict["$set"].items():
                    target[k] = v.isoformat() if isinstance(v, (datetime.datetime, datetime.date)) else v
            if "$inc" in update_dict:
                for k, v in update_dict["$inc"].items():
                    target[k] = target.get(k, 0) + v
            if "$unset" in update_dict:
                for k in update_dict["$unset"]:
                    target.pop(k, None)
            if "$push" in update_dict:
                for k, v in update_dict["$push"].items():
                    target.setdefault(k, []).append(v)
        else:
            for k, v in update_dict.items():
                target[k] = v.isoformat() if isinstance(v, (datetime.datetime, datetime.date)) else v

        target["updated_at"] = now_str
        target["_id"] = doc_id
        data_json = json.dumps(target, default=_json_serial)

        def _do_update():
            with self._get_connection() as conn:
                conn.execute(
                    f'UPDATE "{self.name}" SET data = ?, updated_at = ? WHERE id = ?',
                    (data_json, now_str, doc_id),
                )
                conn.commit()

        await asyncio.to_thread(_do_update)
        return UpdateResult(modified_count=1, matched_count=1)

    async def delete_one(self, filter_dict: dict) -> DeleteResult:
        target = await self.find_one(filter_dict)
        if not target:
            return DeleteResult(deleted_count=0)

        doc_id = target["_id"]

        def _do_delete():
            with self._get_connection() as conn:
                conn.execute(f'DELETE FROM "{self.name}" WHERE id = ?', (doc_id,))
                conn.commit()

        await asyncio.to_thread(_do_delete)
        return DeleteResult(deleted_count=1)

    async def delete_many(self, filter_dict: dict) -> DeleteResult:
        docs = await asyncio.to_thread(self._fetch_all_docs)
        targets = [d for d in docs if _match_filter(d, filter_dict)]
        if not targets:
            return DeleteResult(deleted_count=0)

        ids = [t["_id"] for t in targets]

        def _do_delete_many():
            with self._get_connection() as conn:
                placeholders = ",".join("?" for _ in ids)
                conn.execute(
                    f'DELETE FROM "{self.name}" WHERE id IN ({placeholders})', ids
                )
                conn.commit()

        await asyncio.to_thread(_do_delete_many)
        return DeleteResult(deleted_count=len(targets))


class SQLiteDatabase:
    """A database holding multiple SQLite collections in a single SQLite DB file."""

    def __init__(self, db_path: str):
        self.db_path = os.path.abspath(db_path)
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        self._collections: Dict[str, SQLiteCollection] = {}

    def __getitem__(self, name: str) -> SQLiteCollection:
        if name not in self._collections:
            self._collections[name] = SQLiteCollection(self.db_path, name)
        return self._collections[name]
