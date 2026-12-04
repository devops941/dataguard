from typing import List, Optional
from datetime import datetime, timezone

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.repositories.base import BaseRepository, _to_str_id
from app.models.collections import (
    ANALYSIS_JOBS,
    PROFILING_RESULTS,
    QUALITY_ISSUES,
    QUALITY_SCORES,
)


class AnalysisRepository(BaseRepository):
    """
    Repository for analysis-related collections:
      - analysis_jobs
      - profiling_results
      - quality_issues
      - quality_scores
    """

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        super().__init__(db, ANALYSIS_JOBS)
        self._profiling = db[PROFILING_RESULTS]
        self._issues = db[QUALITY_ISSUES]
        self._scores = db[QUALITY_SCORES]

    # ------------------------------------------------------------------
    # Job helpers
    # ------------------------------------------------------------------

    async def create_job(
        self,
        dataset_id: str,
        job_type: str,
        created_by: str,
    ) -> str:
        """Create a new analysis job and return its ObjectId string."""
        now = datetime.now(timezone.utc)
        doc = {
            "dataset_id": dataset_id,
            "job_type": job_type,
            "status": "pending",
            "progress": 0,
            "created_by": created_by,
            "created_at": now,
            "updated_at": now,
        }
        return await self.insert_one(doc)

    async def get_job(self, job_id: str) -> Optional[dict]:
        """Return a job by its string ObjectId."""
        return await self.find_by_id(job_id)

    async def update_job_status(
        self,
        job_id: str,
        status: str,
        progress: int = 0,
        error_message: Optional[str] = None,
    ) -> bool:
        """
        Update job status, progress, and optional error message.
        Sets ``completed_at`` when status is ``completed`` or ``failed``.
        """
        update: dict = {"status": status, "progress": progress}
        if status in ("completed", "failed"):
            update["completed_at"] = datetime.now(timezone.utc)
        if error_message is not None:
            update["error_message"] = error_message
        return await self.update_by_id(job_id, update)

    async def list_jobs_for_dataset(
        self,
        dataset_id: str,
        job_type: Optional[str] = None,
        limit: int = 20,
    ) -> List[dict]:
        """Return recent jobs for *dataset_id*, optionally filtered by type."""
        filt: dict = {"dataset_id": dataset_id}
        if job_type:
            filt["job_type"] = job_type
        return await self.find_many(filt, sort=[("created_at", -1)], limit=limit)

    # ------------------------------------------------------------------
    # Profiling results
    # ------------------------------------------------------------------

    async def save_profiling_results(self, profiling_doc: dict) -> str:
        """Insert a profiling result document."""
        now = datetime.now(timezone.utc)
        profiling_doc.setdefault("created_at", now)
        profiling_doc.setdefault("updated_at", now)
        result = await self._profiling.insert_one(profiling_doc)
        return str(result.inserted_id)

    async def get_profiling_results(self, dataset_id: str) -> Optional[dict]:
        """Return the most recent profiling result for *dataset_id*."""
        doc = await self._profiling.find_one(
            {"dataset_id": dataset_id},
            sort=[("created_at", -1)],
        )
        return _to_str_id(doc)

    async def get_profiling_by_job(self, job_id: str) -> Optional[dict]:
        """Return the profiling result associated with *job_id*."""
        doc = await self._profiling.find_one({"job_id": job_id})
        return _to_str_id(doc)

    # ------------------------------------------------------------------
    # Quality issues
    # ------------------------------------------------------------------

    async def save_quality_issues(self, issues: List[dict]) -> int:
        """Bulk-insert quality issue documents.  Returns inserted count."""
        if not issues:
            return 0
        now = datetime.now(timezone.utc)
        for issue in issues:
            issue.setdefault("created_at", now)
        result = await self._issues.insert_many(issues)
        return len(result.inserted_ids)

    async def get_quality_issues(
        self,
        job_id: str,
        skip: int = 0,
        limit: int = 50,
    ) -> List[dict]:
        """Return a page of quality issues for *job_id*."""
        cursor = (
            self._issues.find({"job_id": job_id})
            .sort("severity", 1)
            .skip(skip)
            .limit(limit)
        )
        docs = await cursor.to_list(length=limit)
        return [_to_str_id(d) for d in docs]

    async def count_quality_issues(self, job_id: str) -> int:
        """Return total quality issues for *job_id*."""
        return await self._issues.count_documents({"job_id": job_id})

    # ------------------------------------------------------------------
    # Quality scores
    # ------------------------------------------------------------------

    async def save_quality_score(self, score_doc: dict) -> str:
        """Insert a quality score document and return its ObjectId string."""
        now = datetime.now(timezone.utc)
        score_doc.setdefault("created_at", now)
        score_doc.setdefault("updated_at", now)
        result = await self._scores.insert_one(score_doc)
        return str(result.inserted_id)

    async def get_quality_score(self, dataset_id: str) -> Optional[dict]:
        """Return the most recent quality score for *dataset_id*."""
        doc = await self._scores.find_one(
            {"dataset_id": dataset_id},
            sort=[("created_at", -1)],
        )
        return _to_str_id(doc)

    async def get_quality_score_by_job(self, job_id: str) -> Optional[dict]:
        """Return the quality score associated with *job_id*."""
        doc = await self._scores.find_one({"job_id": job_id})
        return _to_str_id(doc)
