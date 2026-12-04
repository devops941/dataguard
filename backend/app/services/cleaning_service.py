"""
Cleaning service – preview and commit data-cleaning operations.
"""
import io
import logging
import secrets
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

import numpy as np
import pandas as pd
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from sklearn.preprocessing import MinMaxScaler, StandardScaler

from app.core.config import settings
from app.models.collections import CLEANING_JOBS
from app.repositories.dataset_repo import DatasetRepository
from app.schemas.cleaning import (
    CleaningCommitRequest,
    CleaningOperation,
    CleaningOperationType,
    CleaningPreviewRequest,
    CleaningPreviewResponse,
    ColumnDiff,
)
from app.schemas.dataset import DatasetResponse
from app.services.dataset_service import _doc_to_response, _storage_path, _load_dataframe

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Operation applicator
# ---------------------------------------------------------------------------

def _apply_operation(df: pd.DataFrame, op: CleaningOperation) -> pd.DataFrame:
    """Apply a single cleaning operation to *df* and return the modified copy."""
    df = df.copy()
    p = op.params or {}

    if op.operation == CleaningOperationType.DROP_DUPLICATES:
        subset = p.get("subset")
        df = df.drop_duplicates(subset=subset)

    elif op.operation == CleaningOperationType.DROP_COLUMN:
        col = op.column
        if col and col in df.columns:
            df = df.drop(columns=[col])

    elif op.operation == CleaningOperationType.RENAME_COLUMN:
        col = op.column
        new_name = p.get("new_name")
        if col and new_name and col in df.columns:
            df = df.rename(columns={col: new_name})

    elif op.operation == CleaningOperationType.FILL_MISSING:
        col = op.column
        strategy = p.get("strategy", "mean")  # mean | median | mode | constant
        value = p.get("value")

        target_cols = [col] if col and col in df.columns else df.columns.tolist()
        for c in target_cols:
            if strategy == "mean":
                fill_val = pd.to_numeric(df[c], errors="coerce").mean()
            elif strategy == "median":
                fill_val = pd.to_numeric(df[c], errors="coerce").median()
            elif strategy == "mode":
                mode_vals = df[c].mode()
                fill_val = mode_vals.iloc[0] if not mode_vals.empty else np.nan
            else:
                fill_val = value
            df[c] = df[c].fillna(fill_val)

    elif op.operation == CleaningOperationType.DROP_MISSING:
        col = op.column
        if col and col in df.columns:
            df = df.dropna(subset=[col])
        else:
            thresh = p.get("thresh")
            df = df.dropna(thresh=thresh)

    elif op.operation == CleaningOperationType.CHANGE_DTYPE:
        col = op.column
        dtype = p.get("dtype", "str")
        if col and col in df.columns:
            try:
                df[col] = df[col].astype(dtype)
            except (ValueError, TypeError) as exc:
                logger.warning("dtype cast failed for '%s' -> '%s': %s", col, dtype, exc)

    elif op.operation == CleaningOperationType.TRIM_WHITESPACE:
        col = op.column
        target_cols = [col] if col and col in df.columns else df.select_dtypes(include="object").columns.tolist()
        for c in target_cols:
            df[c] = df[c].astype(str).str.strip()

    elif op.operation == CleaningOperationType.REPLACE_VALUES:
        col = op.column
        old_val = p.get("old_value")
        new_val = p.get("new_value")
        if col and col in df.columns and old_val is not None:
            df[col] = df[col].replace(old_val, new_val)

    elif op.operation == CleaningOperationType.CLIP_OUTLIERS:
        col = op.column
        lower = p.get("lower")
        upper = p.get("upper")
        if col and col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce").clip(lower=lower, upper=upper)

    elif op.operation == CleaningOperationType.NORMALIZE:
        col = op.column
        target_cols = [col] if col and col in df.columns else df.select_dtypes(include=np.number).columns.tolist()
        scaler = MinMaxScaler()
        for c in target_cols:
            numeric = pd.to_numeric(df[c], errors="coerce")
            if numeric.notna().any():
                df[c] = scaler.fit_transform(numeric.values.reshape(-1, 1)).flatten()

    elif op.operation == CleaningOperationType.STANDARDIZE:
        col = op.column
        target_cols = [col] if col and col in df.columns else df.select_dtypes(include=np.number).columns.tolist()
        scaler = StandardScaler()
        for c in target_cols:
            numeric = pd.to_numeric(df[c], errors="coerce")
            if numeric.notna().any():
                df[c] = scaler.fit_transform(numeric.values.reshape(-1, 1)).flatten()

    return df


def _apply_operations(df: pd.DataFrame, operations: List[CleaningOperation]) -> pd.DataFrame:
    for op in operations:
        df = _apply_operation(df, op)
    return df


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class CleaningService:

    @staticmethod
    async def _load_dataset_df(dataset_id: str, db: AsyncIOMotorDatabase):
        """Return (dataset_doc, dataframe)."""
        repo = DatasetRepository(db)
        doc = await repo.get_by_id(dataset_id)
        if not doc or not doc.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Dataset '{dataset_id}' not found",
            )
        path = _storage_path(doc["storage_key"])
        if not path.exists():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Dataset file not found on disk",
            )
        ext = Path(doc["storage_key"]).suffix.lower()
        df = _load_dataframe(path.read_bytes(), ext)
        return doc, df

    @staticmethod
    async def preview_cleaning(
        request: CleaningPreviewRequest,
        db: AsyncIOMotorDatabase,
    ) -> CleaningPreviewResponse:
        """
        Apply operations on an in-memory copy and return a diff + sample rows.
        Nothing is persisted.
        """
        doc, df_before = await CleaningService._load_dataset_df(request.dataset_id, db)
        df_after = _apply_operations(df_before, request.operations)

        # Column diffs (only columns present in both)
        col_diffs: List[ColumnDiff] = []
        for col in df_before.columns:
            if col not in df_after.columns:
                continue
            col_diffs.append(
                ColumnDiff(
                    column_name=str(col),
                    before_null_count=int(df_before[col].isna().sum()),
                    after_null_count=int(df_after[col].isna().sum()),
                    before_unique_count=int(df_before[col].nunique()),
                    after_unique_count=int(df_after[col].nunique()),
                    before_dtype=str(df_before[col].dtype),
                    after_dtype=str(df_after[col].dtype),
                )
            )

        ops_summary = [
            {"operation": op.operation, "column": op.column, "params": op.params}
            for op in request.operations
        ]

        # JSON-safe sample rows
        def _safe_rows(df: pd.DataFrame, n: int = 20) -> List[Dict[str, Any]]:
            rows = []
            for record in df.head(n).to_dict(orient="records"):
                safe = {}
                for k, v in record.items():
                    try:
                        safe[str(k)] = None if (pd.isna(v) if not isinstance(v, (list, dict)) else False) else v
                    except Exception:
                        safe[str(k)] = str(v)
                rows.append(safe)
            return rows

        return CleaningPreviewResponse(
            dataset_id=request.dataset_id,
            before_rows=len(df_before),
            after_rows=len(df_after),
            rows_removed=len(df_before) - len(df_after),
            before_columns=len(df_before.columns),
            after_columns=len(df_after.columns),
            columns_removed=len(df_before.columns) - len(df_after.columns),
            operations_summary=ops_summary,
            column_diffs=col_diffs,
            sample_data=_safe_rows(df_after),
        )

    @staticmethod
    async def commit_cleaning(
        request: CleaningCommitRequest,
        user_id: str,
        db: AsyncIOMotorDatabase,
    ) -> DatasetResponse:
        """
        Apply operations, persist the cleaned file as a new dataset version,
        and return the updated DatasetResponse.
        """
        doc, df_before = await CleaningService._load_dataset_df(request.dataset_id, db)
        df_cleaned = _apply_operations(df_before, request.operations)

        # Serialise cleaned DataFrame
        ext = Path(doc["storage_key"]).suffix.lower()
        buf = io.BytesIO()
        if ext == ".csv":
            df_cleaned.to_csv(buf, index=False)
        elif ext in (".xlsx", ".xls"):
            df_cleaned.to_excel(buf, index=False, engine="openpyxl")
        elif ext == ".json":
            df_cleaned.to_json(buf, orient="records", indent=2)
        elif ext == ".parquet":
            df_cleaned.to_parquet(buf, index=False)
        else:
            df_cleaned.to_csv(buf, index=False)
            ext = ".csv"

        cleaned_bytes = buf.getvalue()
        import hashlib
        new_checksum = hashlib.sha256(cleaned_bytes).hexdigest()
        new_storage_key = f"{secrets.token_hex(16)}{ext}"
        new_path = _storage_path(new_storage_key)
        new_path.write_bytes(cleaned_bytes)

        repo = DatasetRepository(db)

        if request.save_as_new_version:
            new_version = doc.get("latest_version", 1) + 1
            await repo.update_by_id(
                request.dataset_id,
                {
                    "storage_key": new_storage_key,
                    "checksum": new_checksum,
                    "file_size": len(cleaned_bytes),
                    "row_count": len(df_cleaned),
                    "column_count": len(df_cleaned.columns),
                    "columns": list(df_cleaned.columns.astype(str)),
                    "latest_version": new_version,
                },
            )
            await repo.create_version(
                dataset_id=request.dataset_id,
                version_number=new_version,
                file_path=str(new_path),
                file_size=len(cleaned_bytes),
                checksum=new_checksum,
                created_by=user_id,
                row_count=len(df_cleaned),
                column_count=len(df_cleaned.columns),
            )
        else:
            # Overwrite dataset name if requested
            update: dict = {
                "storage_key": new_storage_key,
                "checksum": new_checksum,
                "file_size": len(cleaned_bytes),
                "row_count": len(df_cleaned),
                "column_count": len(df_cleaned.columns),
                "columns": list(df_cleaned.columns.astype(str)),
            }
            if request.new_dataset_name:
                update["name"] = request.new_dataset_name
            await repo.update_by_id(request.dataset_id, update)

        updated_doc = await repo.get_by_id(request.dataset_id)
        return _doc_to_response(updated_doc)
