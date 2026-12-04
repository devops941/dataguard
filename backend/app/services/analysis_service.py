"""
Analysis service – profiling, quality checks, outlier detection.

Each public method follows the pattern:
  1. Create an analysis_job document (status=pending).
  2. Load the dataset into a Pandas DataFrame.
  3. Compute statistics / issues.
  4. Persist results to their respective collections.
  5. Mark the job completed.
"""
import asyncio
import io
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from scipy import stats as scipy_stats

from app.core.config import settings
from app.repositories.analysis_repo import AnalysisRepository
from app.repositories.dataset_repo import DatasetRepository
from app.schemas.analysis import (
    ColumnStats,
    JobResponse,
    OutlierColumn,
    OutlierResultResponse,
    ProfilingResultResponse,
    QualityDimension,
    QualityIssueResponse,
    QualityScoreResponse,
)

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _storage_path(storage_key: str) -> Path:
    return Path(settings.STORAGE_ROOT) / storage_key


def _load_df(doc: dict) -> pd.DataFrame:
    ext = Path(doc["storage_key"]).suffix.lower()
    path = _storage_path(doc["storage_key"])
    if not path.exists():
        raise FileNotFoundError(f"Dataset file not found: {path}")
    raw = path.read_bytes()
    buf = io.BytesIO(raw)
    if ext == ".csv":
        return pd.read_csv(buf, low_memory=False)
    elif ext in (".xlsx", ".xls"):
        return pd.read_excel(buf, engine="openpyxl" if ext == ".xlsx" else None)
    elif ext == ".json":
        return pd.read_json(buf)
    elif ext == ".parquet":
        return pd.read_parquet(buf)
    raise ValueError(f"Unsupported extension: {ext}")


def _job_doc_to_response(doc: dict) -> JobResponse:
    return JobResponse(
        id=doc["id"],
        dataset_id=doc["dataset_id"],
        job_type=doc["job_type"],
        status=doc["status"],
        progress=doc.get("progress", 0),
        error_message=doc.get("error_message"),
        created_at=doc["created_at"],
        updated_at=doc.get("updated_at"),
        completed_at=doc.get("completed_at"),
        created_by=doc["created_by"],
    )


def _compute_column_stats(df: pd.DataFrame) -> List[ColumnStats]:
    """Compute per-column statistics for profiling."""
    stats_list: List[ColumnStats] = []
    total_rows = len(df)

    for col in df.columns:
        series = df[col]
        null_count = int(series.isna().sum())
        unique_count = int(series.nunique(dropna=True))

        col_stat = ColumnStats(
            name=str(col),
            dtype=str(series.dtype),
            null_count=null_count,
            null_percentage=round(null_count / total_rows * 100, 2) if total_rows else 0.0,
            unique_count=unique_count,
            unique_percentage=round(unique_count / total_rows * 100, 2) if total_rows else 0.0,
        )

        numeric_series = pd.to_numeric(series, errors="coerce").dropna()
        if len(numeric_series) > 0:
            col_stat.min = float(numeric_series.min())
            col_stat.max = float(numeric_series.max())
            col_stat.mean = round(float(numeric_series.mean()), 4)
            col_stat.median = round(float(numeric_series.median()), 4)
            col_stat.std_dev = round(float(numeric_series.std()), 4)
            col_stat.q1 = round(float(numeric_series.quantile(0.25)), 4)
            col_stat.q3 = round(float(numeric_series.quantile(0.75)), 4)
            if len(numeric_series) >= 3:
                col_stat.skewness = round(float(scipy_stats.skew(numeric_series)), 4)
                col_stat.kurtosis = round(float(scipy_stats.kurtosis(numeric_series)), 4)

        str_series = series.dropna().astype(str)
        if series.dtype == object and len(str_series) > 0:
            lengths = str_series.str.len()
            col_stat.min_length = int(lengths.min())
            col_stat.max_length = int(lengths.max())
            col_stat.avg_length = round(float(lengths.mean()), 2)

        # Top-5 value counts
        try:
            vc = series.value_counts().head(5)
            col_stat.top_values = [
                {"value": str(k) if not isinstance(k, (int, float, bool)) else k, "count": int(v)}
                for k, v in vc.items()
            ]
        except Exception:
            pass

        stats_list.append(col_stat)

    return stats_list


def _compute_quality_score(
    df: pd.DataFrame,
    issues: List[dict],
) -> Tuple[float, float, float, float, float, str]:
    """
    Compute (completeness, consistency, validity, uniqueness, overall, grade).
    """
    total_cells = df.size or 1
    total_rows = len(df) or 1

    # Completeness: 1 - missing_rate
    missing = int(df.isna().sum().sum())
    completeness = max(0.0, (1 - missing / total_cells) * 100)

    # Uniqueness: 1 - duplicate_rate
    dup_rows = int(df.duplicated().sum())
    uniqueness = max(0.0, (1 - dup_rows / total_rows) * 100)

    # Validity: penalise by high/critical issues
    high_issues = sum(1 for i in issues if i.get("severity") in ("critical", "high"))
    validity = max(0.0, 100 - high_issues * 5)

    # Consistency: penalise by medium issues
    med_issues = sum(1 for i in issues if i.get("severity") == "medium")
    consistency = max(0.0, 100 - med_issues * 3)

    overall = round((completeness + uniqueness + validity + consistency) / 4, 2)

    if overall >= 90:
        grade = "A"
    elif overall >= 75:
        grade = "B"
    elif overall >= 60:
        grade = "C"
    elif overall >= 45:
        grade = "D"
    else:
        grade = "F"

    return (
        round(completeness, 2),
        round(consistency, 2),
        round(validity, 2),
        round(uniqueness, 2),
        overall,
        grade,
    )


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class AnalysisService:

    @staticmethod
    async def _get_dataset_or_404(dataset_id: str, db: AsyncIOMotorDatabase) -> dict:
        repo = DatasetRepository(db)
        doc = await repo.get_by_id(dataset_id)
        if not doc or not doc.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Dataset '{dataset_id}' not found",
            )
        return doc

    # ------------------------------------------------------------------
    # Profiling
    # ------------------------------------------------------------------

    @staticmethod
    async def start_profiling(
        dataset_id: str,
        user_id: str,
        db: AsyncIOMotorDatabase,
    ) -> JobResponse:
        """Create a profiling job and run it synchronously (suitable for small datasets)."""
        analysis_repo = AnalysisRepository(db)
        dataset_doc = await AnalysisService._get_dataset_or_404(dataset_id, db)

        job_id = await analysis_repo.create_job(dataset_id, "profiling", user_id)
        await analysis_repo.update_job_status(job_id, "running", progress=10)

        try:
            df = _load_df(dataset_doc)
            await analysis_repo.update_job_status(job_id, "running", progress=30)

            total_rows, total_cols = df.shape
            duplicate_rows = int(df.duplicated().sum())
            total_missing = int(df.isna().sum().sum())
            total_cells = df.size or 1

            await analysis_repo.update_job_status(job_id, "running", progress=50)
            column_stats = _compute_column_stats(df)
            await analysis_repo.update_job_status(job_id, "running", progress=80)

            profiling_doc = {
                "dataset_id": dataset_id,
                "job_id": job_id,
                "row_count": total_rows,
                "column_count": total_cols,
                "duplicate_rows": duplicate_rows,
                "duplicate_percentage": round(duplicate_rows / max(total_rows, 1) * 100, 2),
                "total_missing": total_missing,
                "missing_percentage": round(total_missing / total_cells * 100, 2),
                "column_stats": [cs.model_dump() for cs in column_stats],
                "created_at": datetime.now(timezone.utc),
            }
            await analysis_repo.save_profiling_results(profiling_doc)
            await analysis_repo.update_job_status(job_id, "completed", progress=100)
            # Mark dataset as profiled
            dataset_repo = DatasetRepository(db)
            await dataset_repo.update_by_id(dataset_id, {"status": "profiled"})

        except Exception as exc:
            logger.error("Profiling job %s failed: %s", job_id, exc, exc_info=True)
            await analysis_repo.update_job_status(job_id, "failed", error_message=str(exc))

        job_doc = await analysis_repo.get_job(job_id)
        return _job_doc_to_response(job_doc)

    # ------------------------------------------------------------------
    # Quality checks
    # ------------------------------------------------------------------

    @staticmethod
    async def run_quality_checks(
        dataset_id: str,
        user_id: str,
        db: AsyncIOMotorDatabase,
    ) -> JobResponse:
        """Identify quality issues and compute an overall quality score."""
        analysis_repo = AnalysisRepository(db)
        dataset_doc = await AnalysisService._get_dataset_or_404(dataset_id, db)

        job_id = await analysis_repo.create_job(dataset_id, "quality_checks", user_id)
        await analysis_repo.update_job_status(job_id, "running", progress=10)

        try:
            df = _load_df(dataset_doc)
            total_rows = len(df)
            issues: List[dict] = []
            now = datetime.now(timezone.utc)

            await analysis_repo.update_job_status(job_id, "running", progress=20)

            # -- Missing values per column ---------------------------------
            for col in df.columns:
                null_count = int(df[col].isna().sum())
                if null_count == 0:
                    continue
                pct = null_count / max(total_rows, 1) * 100
                severity = "critical" if pct > 50 else "high" if pct > 20 else "medium" if pct > 5 else "low"
                issues.append({
                    "dataset_id": dataset_id,
                    "job_id": job_id,
                    "issue_type": "missing_values",
                    "severity": severity,
                    "column_name": str(col),
                    "description": f"Column '{col}' has {null_count:,} missing values ({pct:.1f}%)",
                    "affected_rows": null_count,
                    "affected_percentage": round(pct, 2),
                    "recommendation": "Consider imputation or dropping rows/column.",
                    "created_at": now,
                })

            await analysis_repo.update_job_status(job_id, "running", progress=40)

            # -- Duplicate rows --------------------------------------------
            dup_count = int(df.duplicated().sum())
            if dup_count > 0:
                pct = dup_count / max(total_rows, 1) * 100
                issues.append({
                    "dataset_id": dataset_id,
                    "job_id": job_id,
                    "issue_type": "duplicate_rows",
                    "severity": "high" if pct > 10 else "medium",
                    "column_name": None,
                    "description": f"Dataset contains {dup_count:,} duplicate rows ({pct:.1f}%)",
                    "affected_rows": dup_count,
                    "affected_percentage": round(pct, 2),
                    "recommendation": "Remove duplicate rows to improve data quality.",
                    "created_at": now,
                })

            await analysis_repo.update_job_status(job_id, "running", progress=60)

            # -- Constant columns -----------------------------------------
            for col in df.columns:
                if df[col].nunique(dropna=True) <= 1:
                    issues.append({
                        "dataset_id": dataset_id,
                        "job_id": job_id,
                        "issue_type": "constant_column",
                        "severity": "low",
                        "column_name": str(col),
                        "description": f"Column '{col}' has only one unique value",
                        "affected_rows": total_rows,
                        "affected_percentage": 100.0,
                        "recommendation": "Consider dropping this column.",
                        "created_at": now,
                    })

            # -- Mixed types (object columns with numbers) -----------------
            for col in df.select_dtypes(include="object").columns:
                numeric_ratio = pd.to_numeric(df[col], errors="coerce").notna().mean()
                if 0.1 < numeric_ratio < 0.9:
                    issues.append({
                        "dataset_id": dataset_id,
                        "job_id": job_id,
                        "issue_type": "mixed_types",
                        "severity": "medium",
                        "column_name": str(col),
                        "description": f"Column '{col}' appears to contain mixed data types",
                        "affected_rows": int(total_rows),
                        "affected_percentage": 100.0,
                        "recommendation": "Standardise column dtype.",
                        "created_at": now,
                    })

            await analysis_repo.update_job_status(job_id, "running", progress=80)

            await analysis_repo.save_quality_issues(issues)

            # Quality score
            completeness, consistency, validity, uniqueness, overall, grade = \
                _compute_quality_score(df, issues)

            dimensions = [
                {"name": "completeness", "score": completeness, "weight": 0.3, "issues_count": sum(1 for i in issues if i["issue_type"] == "missing_values")},
                {"name": "consistency", "score": consistency, "weight": 0.25, "issues_count": sum(1 for i in issues if i["issue_type"] == "mixed_types")},
                {"name": "validity", "score": validity, "weight": 0.25, "issues_count": sum(1 for i in issues if i.get("severity") in ("critical", "high"))},
                {"name": "uniqueness", "score": uniqueness, "weight": 0.2, "issues_count": sum(1 for i in issues if i["issue_type"] == "duplicate_rows")},
            ]

            score_doc = {
                "dataset_id": dataset_id,
                "job_id": job_id,
                "overall_score": overall,
                "completeness": completeness,
                "consistency": consistency,
                "validity": validity,
                "uniqueness": uniqueness,
                "dimensions": dimensions,
                "grade": grade,
                "created_at": datetime.now(timezone.utc),
            }
            await analysis_repo.save_quality_score(score_doc)
            await analysis_repo.update_job_status(job_id, "completed", progress=100)
            # Update dataset status and quality_score for overview/library display
            dataset_repo = DatasetRepository(db)
            await dataset_repo.update_by_id(dataset_id, {
                "status": "analyzed",
                "quality_score": overall,
            })

        except Exception as exc:
            logger.error("Quality checks job %s failed: %s", job_id, exc, exc_info=True)
            await analysis_repo.update_job_status(job_id, "failed", error_message=str(exc))

        job_doc = await analysis_repo.get_job(job_id)
        return _job_doc_to_response(job_doc)

    # ------------------------------------------------------------------
    # Outlier analysis
    # ------------------------------------------------------------------

    @staticmethod
    async def run_outlier_analysis(
        dataset_id: str,
        user_id: str,
        db: AsyncIOMotorDatabase,
    ) -> JobResponse:
        """Detect outliers using IQR method on numeric columns."""
        analysis_repo = AnalysisRepository(db)
        dataset_doc = await AnalysisService._get_dataset_or_404(dataset_id, db)

        job_id = await analysis_repo.create_job(dataset_id, "outlier_analysis", user_id)
        await analysis_repo.update_job_status(job_id, "running", progress=10)

        try:
            df = _load_df(dataset_doc)
            numeric_df = df.select_dtypes(include=[np.number])
            await analysis_repo.update_job_status(job_id, "running", progress=30)

            outlier_columns: List[dict] = []
            total_outliers = 0

            for col in numeric_df.columns:
                series = numeric_df[col].dropna()
                if len(series) < 4:
                    continue
                q1 = float(series.quantile(0.25))
                q3 = float(series.quantile(0.75))
                iqr = q3 - q1
                if iqr == 0:
                    continue
                lower = q1 - 1.5 * iqr
                upper = q3 + 1.5 * iqr
                mask = (numeric_df[col] < lower) | (numeric_df[col] > upper)
                outlier_count = int(mask.sum())
                if outlier_count > 0:
                    total_outliers += outlier_count
                    outlier_columns.append({
                        "column_name": str(col),
                        "method": "IQR",
                        "outlier_count": outlier_count,
                        "outlier_percentage": round(outlier_count / max(len(df), 1) * 100, 2),
                        "lower_bound": round(lower, 4),
                        "upper_bound": round(upper, 4),
                        "outlier_indices": mask[mask].index.tolist()[:100],
                    })

            await analysis_repo.update_job_status(job_id, "running", progress=80)

            outlier_doc = {
                "dataset_id": dataset_id,
                "job_id": job_id,
                "total_outliers": total_outliers,
                "columns_analyzed": len(numeric_df.columns),
                "columns_with_outliers": len(outlier_columns),
                "outlier_columns": outlier_columns,
                "created_at": datetime.now(timezone.utc),
            }
            # Store in a dedicated sub-document on the job
            await analysis_repo.update_by_id(job_id, {"outlier_result": outlier_doc})
            await analysis_repo.update_job_status(job_id, "completed", progress=100)

        except Exception as exc:
            logger.error("Outlier analysis job %s failed: %s", job_id, exc, exc_info=True)
            await analysis_repo.update_job_status(job_id, "failed", error_message=str(exc))

        job_doc = await analysis_repo.get_job(job_id)
        return _job_doc_to_response(job_doc)

    # ------------------------------------------------------------------
    # Read-back helpers
    # ------------------------------------------------------------------

    @staticmethod
    async def get_job(job_id: str, db: AsyncIOMotorDatabase) -> JobResponse:
        repo = AnalysisRepository(db)
        doc = await repo.get_job(job_id)
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Job '{job_id}' not found",
            )
        return _job_doc_to_response(doc)

    @staticmethod
    async def get_profiling_results(
        dataset_id: str,
        db: AsyncIOMotorDatabase,
    ) -> ProfilingResultResponse:
        repo = AnalysisRepository(db)
        doc = await repo.get_profiling_results(dataset_id)
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No profiling results found for dataset '{dataset_id}'",
            )
        return ProfilingResultResponse(
            id=doc["id"],
            dataset_id=doc["dataset_id"],
            job_id=doc["job_id"],
            row_count=doc["row_count"],
            column_count=doc["column_count"],
            duplicate_rows=doc["duplicate_rows"],
            duplicate_percentage=doc["duplicate_percentage"],
            total_missing=doc["total_missing"],
            missing_percentage=doc["missing_percentage"],
            column_stats=[ColumnStats(**cs) for cs in doc.get("column_stats", [])],
            created_at=doc["created_at"],
        )

    @staticmethod
    async def get_quality_issues(
        job_id: str,
        db: AsyncIOMotorDatabase,
        skip: int = 0,
        limit: int = 50,
    ) -> List[QualityIssueResponse]:
        repo = AnalysisRepository(db)
        docs = await repo.get_quality_issues(job_id, skip=skip, limit=limit)
        return [
            QualityIssueResponse(
                id=d["id"],
                dataset_id=d["dataset_id"],
                job_id=d["job_id"],
                issue_type=d["issue_type"],
                severity=d["severity"],
                column_name=d.get("column_name"),
                description=d["description"],
                affected_rows=d.get("affected_rows", 0),
                affected_percentage=d.get("affected_percentage", 0.0),
                sample_values=d.get("sample_values"),
                recommendation=d.get("recommendation"),
                created_at=d["created_at"],
            )
            for d in docs
        ]

    @staticmethod
    async def get_quality_issues_by_dataset(
        dataset_id: str,
        db: AsyncIOMotorDatabase,
        skip: int = 0,
        limit: int = 50,
    ) -> List[QualityIssueResponse]:
        """Return quality issues from the most recent quality-check job for a dataset."""
        repo = AnalysisRepository(db)
        jobs = await repo.list_jobs_for_dataset(dataset_id, job_type="quality_checks", limit=1)
        if not jobs:
            return []
        job_id = jobs[0]["id"]
        return await AnalysisService.get_quality_issues(job_id, db, skip=skip, limit=limit)

    @staticmethod
    async def get_outlier_results_by_dataset(
        dataset_id: str,
        db: AsyncIOMotorDatabase,
    ) -> OutlierResultResponse:
        """Return outlier results from the most recent outlier analysis job for a dataset."""
        repo = AnalysisRepository(db)
        jobs = await repo.list_jobs_for_dataset(dataset_id, job_type="outlier_analysis", limit=1)
        if not jobs:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No outlier analysis found for dataset '{dataset_id}'",
            )
        job_doc = jobs[0]
        outlier_result = job_doc.get("outlier_result", {})
        return OutlierResultResponse(
            id=job_doc["id"],
            dataset_id=dataset_id,
            job_id=job_doc["id"],
            total_outliers=outlier_result.get("total_outliers", 0),
            columns_analyzed=outlier_result.get("columns_analyzed", 0),
            columns_with_outliers=outlier_result.get("columns_with_outliers", 0),
            outlier_columns=[
                OutlierColumn(**col)
                for col in outlier_result.get("outlier_columns", [])
            ],
            created_at=outlier_result.get("created_at", job_doc["created_at"]),
        )

    @staticmethod
    async def get_quality_score(
        dataset_id: str,
        db: AsyncIOMotorDatabase,
    ) -> QualityScoreResponse:
        repo = AnalysisRepository(db)
        doc = await repo.get_quality_score(dataset_id)
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No quality score found for dataset '{dataset_id}'",
            )
        return QualityScoreResponse(
            id=doc["id"],
            dataset_id=doc["dataset_id"],
            job_id=doc["job_id"],
            overall_score=doc["overall_score"],
            completeness=doc["completeness"],
            consistency=doc["consistency"],
            validity=doc["validity"],
            uniqueness=doc["uniqueness"],
            dimensions=[QualityDimension(**d) for d in doc.get("dimensions", [])],
            grade=doc["grade"],
            created_at=doc["created_at"],
        )
