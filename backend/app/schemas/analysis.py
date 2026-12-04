from pydantic import BaseModel, Field
from typing import Optional, List, Any, Dict
from datetime import datetime
from enum import Enum


class JobStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class JobType(str, Enum):
    PROFILING = "profiling"
    QUALITY_CHECKS = "quality_checks"
    OUTLIER_ANALYSIS = "outlier_analysis"
    CLEANING = "cleaning"


class JobResponse(BaseModel):
    id: str
    dataset_id: str
    job_type: str
    status: str
    progress: int = 0  # 0-100
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_by: str

    model_config = {"from_attributes": True}


class ColumnStats(BaseModel):
    name: str
    dtype: str
    null_count: int = 0
    null_percentage: float = 0.0
    unique_count: int = 0
    unique_percentage: float = 0.0
    # Numeric stats
    min: Optional[float] = None
    max: Optional[float] = None
    mean: Optional[float] = None
    median: Optional[float] = None
    std_dev: Optional[float] = None
    q1: Optional[float] = None
    q3: Optional[float] = None
    skewness: Optional[float] = None
    kurtosis: Optional[float] = None
    # String stats
    min_length: Optional[int] = None
    max_length: Optional[int] = None
    avg_length: Optional[float] = None
    # Top values
    top_values: Optional[List[Dict[str, Any]]] = None


class ProfilingResultResponse(BaseModel):
    id: str
    dataset_id: str
    job_id: str
    row_count: int
    column_count: int
    duplicate_rows: int
    duplicate_percentage: float
    total_missing: int
    missing_percentage: float
    column_stats: List[ColumnStats]
    created_at: datetime

    model_config = {"from_attributes": True}


class IssueSeverity(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"
    INFO = "info"


class QualityIssueResponse(BaseModel):
    id: str
    dataset_id: str
    job_id: str
    issue_type: str
    severity: str
    column_name: Optional[str] = None
    description: str
    affected_rows: int = 0
    affected_percentage: float = 0.0
    sample_values: Optional[List[Any]] = None
    recommendation: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class QualityDimension(BaseModel):
    name: str
    score: float  # 0-100
    weight: float
    issues_count: int


class QualityScoreResponse(BaseModel):
    id: str
    dataset_id: str
    job_id: str
    overall_score: float  # 0-100
    completeness: float
    consistency: float
    validity: float
    uniqueness: float
    timeliness: Optional[float] = None
    dimensions: List[QualityDimension]
    grade: str  # A, B, C, D, F
    created_at: datetime

    model_config = {"from_attributes": True}


class OutlierColumn(BaseModel):
    column_name: str
    method: str
    outlier_count: int
    outlier_percentage: float
    lower_bound: Optional[float] = None
    upper_bound: Optional[float] = None
    outlier_indices: Optional[List[int]] = None


class OutlierResultResponse(BaseModel):
    id: str
    dataset_id: str
    job_id: str
    total_outliers: int
    columns_analyzed: int
    columns_with_outliers: int
    outlier_columns: List[OutlierColumn]
    created_at: datetime

    model_config = {"from_attributes": True}
