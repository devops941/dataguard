from pydantic import BaseModel, Field
from typing import Optional, List, Any, Dict
from enum import Enum


class CleaningOperationType(str, Enum):
    DROP_DUPLICATES = "drop_duplicates"
    FILL_MISSING = "fill_missing"
    DROP_MISSING = "drop_missing"
    RENAME_COLUMN = "rename_column"
    DROP_COLUMN = "drop_column"
    CHANGE_DTYPE = "change_dtype"
    TRIM_WHITESPACE = "trim_whitespace"
    REPLACE_VALUES = "replace_values"
    CLIP_OUTLIERS = "clip_outliers"
    NORMALIZE = "normalize"
    STANDARDIZE = "standardize"


class CleaningOperation(BaseModel):
    operation: CleaningOperationType
    column: Optional[str] = None
    params: Optional[Dict[str, Any]] = Field(default_factory=dict)
    description: Optional[str] = None


class CleaningPreviewRequest(BaseModel):
    dataset_id: str
    operations: List[CleaningOperation] = Field(..., min_length=1)


class ColumnDiff(BaseModel):
    column_name: str
    before_null_count: int
    after_null_count: int
    before_unique_count: int
    after_unique_count: int
    before_dtype: str
    after_dtype: str


class CleaningPreviewResponse(BaseModel):
    dataset_id: str
    before_rows: int
    after_rows: int
    rows_removed: int
    before_columns: int
    after_columns: int
    columns_removed: int
    operations_summary: List[Dict[str, Any]]
    column_diffs: List[ColumnDiff]
    sample_data: List[Dict[str, Any]]


class CleaningCommitRequest(BaseModel):
    dataset_id: str
    operations: List[CleaningOperation] = Field(..., min_length=1)
    new_dataset_name: Optional[str] = None
    save_as_new_version: bool = True
