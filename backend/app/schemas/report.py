from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


class ReportFormat(str, Enum):
    PDF = "pdf"
    CSV = "csv"
    XLSX = "xlsx"


class ReportSection(str, Enum):
    OVERVIEW = "overview"
    PROFILING = "profiling"
    QUALITY_ISSUES = "quality_issues"
    QUALITY_SCORE = "quality_score"
    OUTLIERS = "outliers"
    CLEANING_HISTORY = "cleaning_history"


class ReportCreateRequest(BaseModel):
    dataset_id: str
    title: Optional[str] = None
    format: ReportFormat = ReportFormat.PDF
    sections: List[ReportSection] = Field(
        default=[
            ReportSection.OVERVIEW,
            ReportSection.PROFILING,
            ReportSection.QUALITY_ISSUES,
            ReportSection.QUALITY_SCORE,
        ]
    )
    include_charts: bool = True
    notes: Optional[str] = None


class ReportResponse(BaseModel):
    id: str
    dataset_id: str
    title: str
    format: str
    status: str  # pending | generating | ready | failed
    file_path: Optional[str] = None
    file_size: Optional[int] = None
    sections: List[str]
    created_by: str
    created_at: datetime
    completed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}
