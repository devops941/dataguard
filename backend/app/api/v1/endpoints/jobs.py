from typing import List, Optional

from fastapi import APIRouter, Body, Depends, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pydantic import BaseModel

from app.core.database import get_database
from app.core.security import get_current_user
from app.schemas.analysis import (
    JobResponse,
    OutlierResultResponse,
    ProfilingResultResponse,
    QualityIssueResponse,
    QualityScoreResponse,
)
from app.schemas.cleaning import (
    CleaningCommitRequest,
    CleaningOperation,
    CleaningPreviewRequest,
    CleaningPreviewResponse,
)
from app.schemas.dataset import DatasetResponse, DatasetVersionResponse
from app.services.analysis_service import AnalysisService
from app.services.cleaning_service import CleaningService
from app.services.dataset_service import DatasetService

router = APIRouter(tags=["Analysis & Jobs"])


# ---------------------------------------------------------------------------
# Lightweight request bodies for path-param-based cleaning routes
# ---------------------------------------------------------------------------

class _CleaningPreviewBody(BaseModel):
    operations: List[CleaningOperation]


class _CleaningCommitBody(BaseModel):
    operations: List[CleaningOperation]
    new_dataset_name: Optional[str] = None
    save_as_new_version: bool = True


# ---------------------------------------------------------------------------
# Profiling
# ---------------------------------------------------------------------------

@router.post(
    "/datasets/{dataset_id}/profile",
    response_model=JobResponse,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Start dataset profiling",
)
async def start_profiling(
    dataset_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> JobResponse:
    """Kick off statistical profiling for a dataset."""
    return await AnalysisService.start_profiling(dataset_id, current_user["id"], db)


@router.get(
    "/datasets/{dataset_id}/profile",
    response_model=ProfilingResultResponse,
    status_code=status.HTTP_200_OK,
    summary="Get profiling results",
)
async def get_profiling_results(
    dataset_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> ProfilingResultResponse:
    """Return the most recent profiling result for the dataset."""
    return await AnalysisService.get_profiling_results(dataset_id, db)


# ---------------------------------------------------------------------------
# Quality checks
# ---------------------------------------------------------------------------

@router.post(
    "/datasets/{dataset_id}/quality-check",
    response_model=JobResponse,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Run quality checks",
)
async def run_quality_checks(
    dataset_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> JobResponse:
    """Detect quality issues (missing values, duplicates, mixed types, etc.)."""
    return await AnalysisService.run_quality_checks(dataset_id, current_user["id"], db)


@router.get(
    "/datasets/{dataset_id}/quality-issues",
    response_model=List[QualityIssueResponse],
    status_code=status.HTTP_200_OK,
    summary="Get quality issues for a dataset",
)
async def get_quality_issues_for_dataset(
    dataset_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> List[QualityIssueResponse]:
    """Return quality issues from the most recent quality-check job for a dataset."""
    return await AnalysisService.get_quality_issues_by_dataset(dataset_id, db, skip=skip, limit=limit)


@router.get(
    "/datasets/{dataset_id}/quality-score",
    response_model=QualityScoreResponse,
    status_code=status.HTTP_200_OK,
    summary="Get quality score",
)
async def get_quality_score(
    dataset_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> QualityScoreResponse:
    """Return the most recent quality score for the dataset."""
    return await AnalysisService.get_quality_score(dataset_id, db)


# ---------------------------------------------------------------------------
# Outlier analysis
# ---------------------------------------------------------------------------

@router.post(
    "/datasets/{dataset_id}/outlier-analysis",
    response_model=JobResponse,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Run outlier analysis",
)
async def run_outlier_analysis(
    dataset_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> JobResponse:
    """Run IQR-based outlier detection on all numeric columns."""
    return await AnalysisService.run_outlier_analysis(dataset_id, current_user["id"], db)


@router.get(
    "/datasets/{dataset_id}/outliers",
    response_model=OutlierResultResponse,
    status_code=status.HTTP_200_OK,
    summary="Get outlier analysis results",
)
async def get_outlier_results(
    dataset_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> OutlierResultResponse:
    """Return outlier results from the most recent outlier analysis job."""
    return await AnalysisService.get_outlier_results_by_dataset(dataset_id, db)


# ---------------------------------------------------------------------------
# Versions
# ---------------------------------------------------------------------------

@router.get(
    "/datasets/{dataset_id}/versions",
    response_model=List[DatasetVersionResponse],
    status_code=status.HTTP_200_OK,
    summary="List dataset versions",
)
async def list_dataset_versions(
    dataset_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> List[DatasetVersionResponse]:
    """Return all versions for a dataset, newest first."""
    return await DatasetService.get_versions(dataset_id, current_user["id"], db)


# ---------------------------------------------------------------------------
# Cleaning
# ---------------------------------------------------------------------------

@router.post(
    "/datasets/{dataset_id}/clean/preview",
    response_model=CleaningPreviewResponse,
    status_code=status.HTTP_200_OK,
    summary="Preview cleaning operations",
)
async def preview_cleaning(
    dataset_id: str,
    body: _CleaningPreviewBody,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> CleaningPreviewResponse:
    """Apply cleaning operations on an in-memory copy and return a diff. Nothing is persisted."""
    full_request = CleaningPreviewRequest(dataset_id=dataset_id, operations=body.operations)
    return await CleaningService.preview_cleaning(full_request, db)


@router.post(
    "/datasets/{dataset_id}/clean/commit",
    response_model=DatasetResponse,
    status_code=status.HTTP_200_OK,
    summary="Commit cleaning operations",
)
async def commit_cleaning(
    dataset_id: str,
    body: _CleaningCommitBody,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> DatasetResponse:
    """Apply cleaning operations and persist the result as a new dataset version."""
    full_request = CleaningCommitRequest(
        dataset_id=dataset_id,
        operations=body.operations,
        new_dataset_name=body.new_dataset_name,
        save_as_new_version=body.save_as_new_version,
    )
    return await CleaningService.commit_cleaning(full_request, current_user["id"], db)


# ---------------------------------------------------------------------------
# Job status (generic)
# ---------------------------------------------------------------------------

@router.get(
    "/jobs/{job_id}",
    response_model=JobResponse,
    status_code=status.HTTP_200_OK,
    summary="Get job status",
)
async def get_job(
    job_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> JobResponse:
    """Poll the status of any analysis job by its ID."""
    return await AnalysisService.get_job(job_id, db)


@router.get(
    "/jobs/{job_id}/issues",
    response_model=List[QualityIssueResponse],
    status_code=status.HTTP_200_OK,
    summary="Get quality issues for a job",
)
async def get_quality_issues_by_job(
    job_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> List[QualityIssueResponse]:
    """Return a paginated list of quality issues found by a specific job."""
    return await AnalysisService.get_quality_issues(job_id, db, skip=skip, limit=limit)
