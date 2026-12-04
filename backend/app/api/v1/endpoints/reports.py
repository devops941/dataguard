from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import StreamingResponse
from motor.motor_asyncio import AsyncIOMotorDatabase
from pydantic import BaseModel

from app.core.database import get_database
from app.core.security import get_current_user
from app.schemas.report import ReportCreateRequest, ReportResponse
from app.services.report_service import ReportService

router = APIRouter(prefix="/reports", tags=["Reports"])


class ReportListResponse(BaseModel):
    items: List[ReportResponse]
    total: int
    page: int = 1
    page_size: int = 50
    pages: int = 1


@router.get(
    "",
    response_model=ReportListResponse,
    status_code=status.HTTP_200_OK,
    summary="List reports",
)
async def list_reports(
    dataset_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> ReportListResponse:
    """Return reports created by the current user."""
    import math
    skip = (page - 1) * page_size
    items, total = await ReportService.list_reports(
        current_user["id"], db, dataset_id=dataset_id, skip=skip, limit=page_size
    )
    return ReportListResponse(
        items=items, total=total, page=page, page_size=page_size,
        pages=math.ceil(total / page_size) if page_size else 1,
    )


@router.post(
    "",
    response_model=ReportResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Generate a quality report",
)
async def create_report(
    body: ReportCreateRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> ReportResponse:
    """
    Generate a quality report for a dataset in PDF, CSV, or XLSX format.

    The report is built synchronously and stored on disk.  The response
    includes the ``id`` which can be used to download the file.
    """
    return await ReportService.create_report(body, current_user["id"], db)


@router.get(
    "/{report_id}",
    response_model=ReportResponse,
    status_code=status.HTTP_200_OK,
    summary="Get report metadata",
)
async def get_report(
    report_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> ReportResponse:
    """Return metadata for a previously generated report."""
    return await ReportService.get_report(report_id, db)


@router.delete(
    "/{report_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a report",
)
async def delete_report(
    report_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> None:
    """Delete a report record and its file from disk."""
    await ReportService.delete_report(report_id, current_user["id"], db)


@router.get(
    "/{report_id}/download",
    summary="Download a generated report file",
    response_class=StreamingResponse,
)
async def download_report(
    report_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> StreamingResponse:
    """
    Stream the generated report file (PDF / CSV / XLSX) as a download.

    Returns HTTP 409 if the report is still being generated.
    """
    return await ReportService.get_report_download(report_id, db)
