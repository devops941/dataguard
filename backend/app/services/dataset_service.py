import hashlib
import io
import logging
import os
import secrets
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import pandas as pd
from fastapi import HTTPException, UploadFile, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.config import settings
from app.repositories.dataset_repo import DatasetRepository
from app.schemas.dataset import (
    ColumnPreview,
    DatasetPreview,
    DatasetResponse,
    DatasetVersionResponse,
)

logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls", ".json", ".parquet"}
ALLOWED_CONTENT_TYPES = {
    "text/csv",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/json",
    "application/octet-stream",  # parquet / generic binary
}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _assert_allowed(filename: str) -> str:
    """Return the lower-case extension or raise HTTP 400."""
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}",
        )
    return ext


def _sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _storage_path(storage_key: str) -> Path:
    root = Path(settings.STORAGE_ROOT)
    root.mkdir(parents=True, exist_ok=True)
    return root / storage_key


def _load_dataframe(file_bytes: bytes, ext: str) -> pd.DataFrame:
    """Read bytes into a DataFrame according to file extension."""
    buf = io.BytesIO(file_bytes)
    if ext == ".csv":
        return pd.read_csv(buf, low_memory=False)
    elif ext in (".xlsx", ".xls"):
        return pd.read_excel(buf, engine="openpyxl" if ext == ".xlsx" else None)
    elif ext == ".json":
        return pd.read_json(buf)
    elif ext == ".parquet":
        return pd.read_parquet(buf)
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported file type")


def _doc_to_response(doc: dict) -> DatasetResponse:
    return DatasetResponse(
        id=doc["id"],
        name=doc["name"],
        description=doc.get("description"),
        workspace_id=doc["workspace_id"],
        created_by=doc["created_by"],
        uploaded_by=doc.get("created_by"),
        format=doc.get("file_type", ""),
        file_name=doc["file_name"],
        file_type=doc["file_type"],
        file_size=doc["file_size"],
        row_count=doc.get("row_count"),
        column_count=doc.get("column_count"),
        columns=doc.get("columns"),
        checksum=doc["checksum"],
        storage_key=doc["storage_key"],
        latest_version=doc.get("latest_version", 1),
        tags=doc.get("tags", []),
        is_active=doc.get("is_active", True),
        status=doc.get("status", "uploaded"),
        quality_score=doc.get("quality_score"),
        created_at=doc["created_at"],
        updated_at=doc.get("updated_at"),
    )


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class DatasetService:

    @staticmethod
    async def upload_dataset(
        file: UploadFile,
        workspace_id: str,
        user_id: str,
        db: AsyncIOMotorDatabase,
        name: Optional[str] = None,
        description: Optional[str] = None,
        tags: Optional[List[str]] = None,
    ) -> DatasetResponse:
        """
        Validate, store, and register an uploaded dataset file.

        Steps:
        1. Validate extension and size.
        2. Read bytes and compute SHA-256 checksum.
        3. Parse into DataFrame to extract shape and column names.
        4. Save raw bytes to ``STORAGE_ROOT/{random_key}``.
        5. Insert metadata into MongoDB.
        """
        filename = file.filename or "upload"
        ext = _assert_allowed(filename)

        # Read all bytes at once (guarded by MAX_UPLOAD_MB)
        file_bytes = await file.read()
        max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
        if len(file_bytes) > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_MB} MB",
            )

        checksum = _sha256_bytes(file_bytes)

        # Parse to get shape
        try:
            df = _load_dataframe(file_bytes, ext)
        except HTTPException:
            raise
        except Exception as exc:
            logger.warning("Failed to parse uploaded file '%s': %s", filename, exc)
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Could not parse file: {exc}",
            )

        row_count, col_count = df.shape
        if row_count > settings.MAX_ROWS:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Dataset has {row_count:,} rows which exceeds the limit of {settings.MAX_ROWS:,}",
            )
        if col_count > settings.MAX_COLUMNS:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Dataset has {col_count} columns which exceeds the limit of {settings.MAX_COLUMNS}",
            )

        # Persist raw bytes
        storage_key = f"{secrets.token_hex(16)}{ext}"
        storage_path = _storage_path(storage_key)
        storage_path.write_bytes(file_bytes)

        # Register metadata
        repo = DatasetRepository(db)
        dataset_id = await repo.create_dataset(
            name=name or Path(filename).stem,
            workspace_id=workspace_id,
            created_by=user_id,
            file_name=filename,
            file_type=ext.lstrip("."),
            file_size=len(file_bytes),
            checksum=checksum,
            storage_key=storage_key,
            row_count=row_count,
            column_count=col_count,
            columns=list(df.columns.astype(str)),
            description=description,
            tags=tags,
        )

        # Also create version record
        await repo.create_version(
            dataset_id=dataset_id,
            version_number=1,
            file_path=str(storage_path),
            file_size=len(file_bytes),
            checksum=checksum,
            created_by=user_id,
            row_count=row_count,
            column_count=col_count,
        )

        doc = await repo.get_by_id(dataset_id)
        return _doc_to_response(doc)

    @staticmethod
    async def list_datasets(
        workspace_id: str,
        user_id: str,
        db: AsyncIOMotorDatabase,
        skip: int = 0,
        limit: int = 50,
        search: Optional[str] = None,
        status_filter: Optional[str] = None,
    ) -> Tuple[List[DatasetResponse], int]:
        """Return (items, total) for the workspace."""
        repo = DatasetRepository(db)
        docs, total = await repo.list_by_workspace(
            workspace_id, skip=skip, limit=limit, search=search, status_filter=status_filter
        )
        return [_doc_to_response(d) for d in docs], total

    @staticmethod
    async def get_dataset(
        dataset_id: str,
        user_id: str,
        db: AsyncIOMotorDatabase,
    ) -> DatasetResponse:
        """Return a single dataset or raise HTTP 404."""
        repo = DatasetRepository(db)
        doc = await repo.get_by_id(dataset_id)
        if not doc or not doc.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Dataset '{dataset_id}' not found",
            )
        return _doc_to_response(doc)

    @staticmethod
    async def preview_dataset(
        dataset_id: str,
        user_id: str,
        db: AsyncIOMotorDatabase,
        rows: int = 50,
    ) -> DatasetPreview:
        """
        Return the first *rows* rows of the dataset with per-column statistics.
        """
        repo = DatasetRepository(db)
        doc = await repo.get_by_id(dataset_id)
        if not doc or not doc.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Dataset '{dataset_id}' not found",
            )

        storage_path = _storage_path(doc["storage_key"])
        if not storage_path.exists():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Dataset file not found on disk",
            )

        ext = Path(doc["storage_key"]).suffix.lower()
        try:
            df = _load_dataframe(storage_path.read_bytes(), ext)
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Could not read dataset: {exc}",
            )

        preview_df = df.head(rows)
        total_rows = len(df)

        columns: List[ColumnPreview] = []
        for col in df.columns:
            series = df[col]
            columns.append(
                ColumnPreview(
                    name=str(col),
                    dtype=str(series.dtype),
                    null_count=int(series.isna().sum()),
                    unique_count=int(series.nunique()),
                    sample_values=series.dropna().head(5).tolist(),
                )
            )

        # Serialise preview rows to JSON-safe dicts
        data: List[Dict[str, Any]] = []
        for record in preview_df.to_dict(orient="records"):
            safe_record: Dict[str, Any] = {}
            for k, v in record.items():
                if pd.isna(v) if not isinstance(v, (list, dict)) else False:
                    safe_record[str(k)] = None
                else:
                    safe_record[str(k)] = v
            data.append(safe_record)

        return DatasetPreview(
            dataset_id=dataset_id,
            name=doc["name"],
            rows_shown=len(preview_df),
            total_rows=total_rows,
            columns=columns,
            data=data,
        )

    @staticmethod
    async def get_versions(
        dataset_id: str,
        user_id: str,
        db: AsyncIOMotorDatabase,
    ) -> List[DatasetVersionResponse]:
        """Return all versions for a dataset, newest first."""
        repo = DatasetRepository(db)
        doc = await repo.get_by_id(dataset_id)
        if not doc or not doc.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Dataset '{dataset_id}' not found",
            )
        version_docs = await repo.list_versions(dataset_id)
        return [
            DatasetVersionResponse(
                id=v["id"],
                dataset_id=v["dataset_id"],
                version_number=v["version_number"],
                file_path=v.get("file_path", ""),
                file_size=v.get("file_size", 0),
                row_count=v.get("row_count"),
                column_count=v.get("column_count"),
                checksum=v.get("checksum", ""),
                created_at=v["created_at"],
                created_by=v.get("created_by", ""),
            )
            for v in version_docs
        ]

    @staticmethod
    async def delete_dataset(
        dataset_id: str,
        user_id: str,
        db: AsyncIOMotorDatabase,
    ) -> bool:
        """Soft-delete a dataset."""
        repo = DatasetRepository(db)
        doc = await repo.get_by_id(dataset_id)
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Dataset '{dataset_id}' not found",
            )
        return await repo.soft_delete(dataset_id)
