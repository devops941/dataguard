from typing import List, Optional

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.security import get_current_user
from app.schemas.dataset import DatasetListResponse, DatasetPreview, DatasetResponse
from app.services.dataset_service import DatasetService

router = APIRouter(prefix="/datasets", tags=["Datasets"])


async def _do_upload(
    file: UploadFile,
    workspace_id: Optional[str],
    name: Optional[str],
    description: Optional[str],
    tags: Optional[str],
    current_user: dict,
    db: AsyncIOMotorDatabase,
) -> DatasetResponse:
    tag_list: Optional[List[str]] = (
        [t.strip() for t in tags.split(",") if t.strip()] if tags else None
    )
    effective_workspace = workspace_id or current_user["id"]
    return await DatasetService.upload_dataset(
        file=file,
        workspace_id=effective_workspace,
        user_id=current_user["id"],
        db=db,
        name=name,
        description=description,
        tags=tag_list,
    )


@router.post(
    "/upload",
    response_model=DatasetResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a new dataset (alias)",
)
async def upload_dataset_alias(
    file: UploadFile = File(..., description="CSV, XLSX, XLS, JSON, or Parquet file"),
    workspace_id: Optional[str] = Form(None, description="Target workspace ID"),
    name: Optional[str] = Form(None, description="Custom dataset name"),
    description: Optional[str] = Form(None),
    tags: Optional[str] = Form(None, description="Comma-separated tags"),
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> DatasetResponse:
    """Upload endpoint used by the frontend (workspace_id defaults to user ID)."""
    return await _do_upload(file, workspace_id, name, description, tags, current_user, db)


@router.post(
    "",
    response_model=DatasetResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a new dataset",
)
async def upload_dataset(
    file: UploadFile = File(..., description="CSV, XLSX, XLS, JSON, or Parquet file"),
    workspace_id: Optional[str] = Form(None, description="Target workspace ID"),
    name: Optional[str] = Form(None, description="Custom dataset name"),
    description: Optional[str] = Form(None),
    tags: Optional[str] = Form(None, description="Comma-separated tags"),
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> DatasetResponse:
    """Upload a dataset file (CSV / XLSX / XLS / JSON / Parquet)."""
    return await _do_upload(file, workspace_id, name, description, tags, current_user, db)


@router.get(
    "",
    response_model=DatasetListResponse,
    status_code=status.HTTP_200_OK,
    summary="List datasets in a workspace",
)
async def list_datasets(
    workspace_id: Optional[str] = Query(None, description="Workspace ID (defaults to caller's user ID)"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    page: int = Query(1, ge=1, description="Page number (1-based)"),
    page_size: int = Query(50, ge=1, le=200, description="Items per page"),
    search: Optional[str] = Query(None, description="Search by name"),
    status: Optional[str] = Query(None, description="Filter by status"),
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> DatasetListResponse:
    """Return a paginated list of datasets belonging to *workspace_id*."""
    effective_workspace = workspace_id or current_user["id"]
    effective_skip = skip if skip > 0 else (page - 1) * page_size
    effective_limit = limit if skip > 0 else page_size
    items, total = await DatasetService.list_datasets(
        workspace_id=effective_workspace,
        user_id=current_user["id"],
        db=db,
        skip=effective_skip,
        limit=effective_limit,
        search=search,
        status_filter=status,
    )
    import math
    pages = math.ceil(total / effective_limit) if effective_limit else 1
    return DatasetListResponse(
        items=items,
        total=total,
        skip=effective_skip,
        limit=effective_limit,
        page=page,
        page_size=effective_limit,
        pages=pages,
    )


@router.get(
    "/{dataset_id}",
    response_model=DatasetResponse,
    status_code=status.HTTP_200_OK,
    summary="Get dataset metadata",
)
async def get_dataset(
    dataset_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> DatasetResponse:
    """Return full metadata for a single dataset."""
    return await DatasetService.get_dataset(
        dataset_id=dataset_id,
        user_id=current_user["id"],
        db=db,
    )


@router.get(
    "/{dataset_id}/preview",
    response_model=DatasetPreview,
    status_code=status.HTTP_200_OK,
    summary="Preview dataset rows",
)
async def preview_dataset(
    dataset_id: str,
    rows: int = Query(50, ge=1, le=500, description="Number of rows to return"),
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> DatasetPreview:
    """
    Return the first *rows* rows of a dataset along with per-column statistics
    (null count, unique count, sample values, dtype).
    """
    return await DatasetService.preview_dataset(
        dataset_id=dataset_id,
        user_id=current_user["id"],
        db=db,
        rows=rows,
    )


@router.delete(
    "/{dataset_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete (soft-delete) a dataset",
)
async def delete_dataset(
    dataset_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
) -> None:
    """
    Soft-delete a dataset (marks it as inactive; data is not erased from disk).
    """
    await DatasetService.delete_dataset(
        dataset_id=dataset_id,
        user_id=current_user["id"],
        db=db,
    )
