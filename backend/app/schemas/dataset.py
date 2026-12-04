from pydantic import BaseModel, Field
from typing import Optional, List, Any, Dict
from datetime import datetime


class DatasetVersionResponse(BaseModel):
    id: str
    dataset_id: str
    version_number: int
    file_path: str
    file_size: int
    row_count: Optional[int] = None
    column_count: Optional[int] = None
    checksum: str
    created_at: datetime
    created_by: str

    model_config = {"from_attributes": True}


class DatasetResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    workspace_id: str
    created_by: str
    # Alias used by frontend
    uploaded_by: Optional[str] = None
    file_name: str
    file_type: str
    # Alias used by frontend (same as file_type)
    format: Optional[str] = None
    file_size: int
    row_count: Optional[int] = None
    column_count: Optional[int] = None
    columns: Optional[List[str]] = None
    checksum: str
    storage_key: str
    latest_version: int = 1
    tags: List[str] = []
    is_active: bool = True
    # Analysis state fields used by frontend
    status: str = "uploaded"
    quality_score: Optional[float] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class DatasetListResponse(BaseModel):
    items: List[DatasetResponse]
    total: int
    skip: int
    limit: int
    page: int = 1
    page_size: int = 50
    pages: int = 1


class ColumnPreview(BaseModel):
    name: str
    dtype: str
    sample_values: List[Any] = []
    null_count: int = 0
    unique_count: int = 0


class DatasetPreview(BaseModel):
    dataset_id: str
    name: str
    rows_shown: int
    total_rows: int
    columns: List[ColumnPreview]
    data: List[Dict[str, Any]]
