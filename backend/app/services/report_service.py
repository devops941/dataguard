"""
Report service – generate PDF, CSV, and XLSX quality reports.
"""
import io
import logging
import secrets
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from fastapi.responses import FileResponse, StreamingResponse
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.config import settings
from app.models.collections import REPORTS
from app.repositories.analysis_repo import AnalysisRepository
from app.repositories.dataset_repo import DatasetRepository
from app.repositories.base import BaseRepository, _to_str_id
from app.schemas.report import ReportCreateRequest, ReportResponse, ReportFormat, ReportSection

logger = logging.getLogger(__name__)


def _reports_path() -> Path:
    p = Path(settings.STORAGE_ROOT) / "reports"
    p.mkdir(parents=True, exist_ok=True)
    return p


# ---------------------------------------------------------------------------
# PDF builder (ReportLab)
# ---------------------------------------------------------------------------

def _build_pdf(
    title: str,
    dataset_doc: dict,
    profiling: Optional[dict],
    quality_score: Optional[dict],
    issues: List[dict],
    sections: List[str],
    notes: Optional[str],
) -> bytes:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    from reportlab.platypus import (
        SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
    )

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=2 * cm, bottomMargin=2 * cm)
    styles = getSampleStyleSheet()
    story = []

    H1 = styles["Heading1"]
    H2 = styles["Heading2"]
    BODY = styles["BodyText"]

    story.append(Paragraph(title, H1))
    story.append(Paragraph(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M UTC')}", BODY))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.grey))
    story.append(Spacer(1, 0.4 * cm))

    # Overview
    if "overview" in sections:
        story.append(Paragraph("Dataset Overview", H2))
        overview_data = [
            ["Property", "Value"],
            ["Name", dataset_doc.get("name", "")],
            ["File", dataset_doc.get("file_name", "")],
            ["Type", dataset_doc.get("file_type", "").upper()],
            ["Rows", f"{dataset_doc.get('row_count', 'N/A'):,}" if isinstance(dataset_doc.get("row_count"), int) else "N/A"],
            ["Columns", str(dataset_doc.get("column_count", "N/A"))],
            ["Size", f"{dataset_doc.get('file_size', 0) / 1024:.1f} KB"],
            ["Checksum (SHA-256)", dataset_doc.get("checksum", "")[:20] + "..."],
        ]
        tbl = Table(overview_data, colWidths=[5 * cm, 11 * cm])
        tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#2563EB")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F3F4F6")]),
        ]))
        story.append(tbl)
        story.append(Spacer(1, 0.5 * cm))

    # Quality score
    if "quality_score" in sections and quality_score:
        story.append(Paragraph("Quality Score", H2))
        grade = quality_score.get("grade", "N/A")
        overall = quality_score.get("overall_score", 0)
        score_data = [
            ["Metric", "Score"],
            ["Overall Score", f"{overall:.1f} / 100  (Grade: {grade})"],
            ["Completeness", f"{quality_score.get('completeness', 0):.1f}%"],
            ["Consistency", f"{quality_score.get('consistency', 0):.1f}%"],
            ["Validity", f"{quality_score.get('validity', 0):.1f}%"],
            ["Uniqueness", f"{quality_score.get('uniqueness', 0):.1f}%"],
        ]
        tbl = Table(score_data, colWidths=[8 * cm, 8 * cm])
        tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#059669")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#ECFDF5")]),
        ]))
        story.append(tbl)
        story.append(Spacer(1, 0.5 * cm))

    # Quality issues
    if "quality_issues" in sections and issues:
        story.append(Paragraph(f"Quality Issues ({len(issues)} total)", H2))
        issue_data = [["Severity", "Type", "Column", "Description"]]
        for issue in issues[:50]:  # cap at 50 for PDF
            issue_data.append([
                issue.get("severity", "").upper(),
                issue.get("issue_type", ""),
                issue.get("column_name") or "-",
                issue.get("description", "")[:80],
            ])
        tbl = Table(issue_data, colWidths=[2.5 * cm, 3.5 * cm, 3 * cm, 7 * cm])
        tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#DC2626")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#FEF2F2")]),
        ]))
        story.append(tbl)
        story.append(Spacer(1, 0.5 * cm))

    # Notes
    if notes:
        story.append(Paragraph("Notes", H2))
        story.append(Paragraph(notes, BODY))

    doc.build(story)
    return buf.getvalue()


# ---------------------------------------------------------------------------
# XLSX builder
# ---------------------------------------------------------------------------

def _build_xlsx(
    dataset_doc: dict,
    profiling: Optional[dict],
    quality_score: Optional[dict],
    issues: List[dict],
    sections: List[str],
) -> bytes:
    import xlsxwriter

    buf = io.BytesIO()
    wb = xlsxwriter.Workbook(buf, {"in_memory": True})

    header_fmt = wb.add_format({"bold": True, "bg_color": "#2563EB", "font_color": "white", "border": 1})
    cell_fmt = wb.add_format({"border": 1})
    alt_fmt = wb.add_format({"border": 1, "bg_color": "#F3F4F6"})

    if "overview" in sections:
        ws = wb.add_worksheet("Overview")
        rows = [
            ("Name", dataset_doc.get("name", "")),
            ("File", dataset_doc.get("file_name", "")),
            ("Type", dataset_doc.get("file_type", "").upper()),
            ("Rows", dataset_doc.get("row_count", "")),
            ("Columns", dataset_doc.get("column_count", "")),
            ("File Size (bytes)", dataset_doc.get("file_size", "")),
            ("Checksum", dataset_doc.get("checksum", "")),
        ]
        ws.write_row(0, 0, ["Property", "Value"], header_fmt)
        for i, (k, v) in enumerate(rows, start=1):
            fmt = cell_fmt if i % 2 == 0 else alt_fmt
            ws.write(i, 0, k, fmt)
            ws.write(i, 1, v, fmt)
        ws.set_column(0, 0, 20)
        ws.set_column(1, 1, 50)

    if "quality_score" in sections and quality_score:
        ws = wb.add_worksheet("Quality Score")
        headers = ["Metric", "Score"]
        ws.write_row(0, 0, headers, header_fmt)
        score_rows = [
            ("Overall Score", quality_score.get("overall_score", 0)),
            ("Grade", quality_score.get("grade", "")),
            ("Completeness", quality_score.get("completeness", 0)),
            ("Consistency", quality_score.get("consistency", 0)),
            ("Validity", quality_score.get("validity", 0)),
            ("Uniqueness", quality_score.get("uniqueness", 0)),
        ]
        for i, (k, v) in enumerate(score_rows, start=1):
            ws.write(i, 0, k, cell_fmt)
            ws.write(i, 1, v, cell_fmt)
        ws.set_column(0, 1, 20)

    if "quality_issues" in sections and issues:
        ws = wb.add_worksheet("Quality Issues")
        headers = ["Severity", "Type", "Column", "Description", "Affected Rows", "Affected %", "Recommendation"]
        ws.write_row(0, 0, headers, header_fmt)
        for i, issue in enumerate(issues, start=1):
            fmt = cell_fmt if i % 2 == 0 else alt_fmt
            ws.write_row(i, 0, [
                issue.get("severity", ""),
                issue.get("issue_type", ""),
                issue.get("column_name") or "",
                issue.get("description", ""),
                issue.get("affected_rows", 0),
                issue.get("affected_percentage", 0),
                issue.get("recommendation") or "",
            ], fmt)
        for col_idx, width in enumerate([12, 18, 18, 50, 14, 12, 40]):
            ws.set_column(col_idx, col_idx, width)

    if "profiling" in sections and profiling:
        ws = wb.add_worksheet("Profiling")
        headers = ["Column", "Dtype", "Null Count", "Null %", "Unique Count", "Unique %", "Min", "Max", "Mean", "Std Dev"]
        ws.write_row(0, 0, headers, header_fmt)
        for i, cs in enumerate(profiling.get("column_stats", []), start=1):
            fmt = cell_fmt if i % 2 == 0 else alt_fmt
            ws.write_row(i, 0, [
                cs.get("name", ""),
                cs.get("dtype", ""),
                cs.get("null_count", 0),
                cs.get("null_percentage", 0),
                cs.get("unique_count", 0),
                cs.get("unique_percentage", 0),
                cs.get("min", ""),
                cs.get("max", ""),
                cs.get("mean", ""),
                cs.get("std_dev", ""),
            ], fmt)
        for col_idx, width in enumerate([20, 12, 12, 10, 14, 10, 12, 12, 12, 12]):
            ws.set_column(col_idx, col_idx, width)

    wb.close()
    return buf.getvalue()


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class ReportService:

    @staticmethod
    async def create_report(
        request: ReportCreateRequest,
        user_id: str,
        db: AsyncIOMotorDatabase,
    ) -> ReportResponse:
        """Generate a report and persist it to disk and MongoDB."""
        dataset_repo = DatasetRepository(db)
        analysis_repo = AnalysisRepository(db)

        dataset_doc = await dataset_repo.get_by_id(request.dataset_id)
        if not dataset_doc or not dataset_doc.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Dataset '{request.dataset_id}' not found",
            )

        # Create report record (pending)
        now = datetime.now(timezone.utc)
        title = request.title or f"{dataset_doc['name']} – Quality Report"
        report_doc = {
            "dataset_id": request.dataset_id,
            "title": title,
            "format": request.format,
            "status": "generating",
            "sections": [s.value for s in request.sections],
            "created_by": user_id,
            "created_at": now,
            "updated_at": now,
        }
        reports_col = db[REPORTS]
        result = await reports_col.insert_one(report_doc)
        report_id = str(result.inserted_id)

        try:
            sections = [s.value for s in request.sections]
            profiling = await analysis_repo.get_profiling_results(request.dataset_id)
            quality_score = await analysis_repo.get_quality_score(request.dataset_id)
            issues: List[dict] = []
            if quality_score:
                raw_issues = await analysis_repo.get_quality_issues(quality_score["job_id"], limit=500)
                issues = [i if isinstance(i, dict) else i.model_dump() for i in raw_issues]

            report_path = _reports_path()
            filename = f"report_{report_id}.{request.format.value}"
            file_path = report_path / filename

            if request.format == ReportFormat.PDF:
                file_bytes = _build_pdf(
                    title=title,
                    dataset_doc=dataset_doc,
                    profiling=profiling,
                    quality_score=quality_score,
                    issues=issues,
                    sections=sections,
                    notes=request.notes,
                )
            elif request.format == ReportFormat.XLSX:
                file_bytes = _build_xlsx(
                    dataset_doc=dataset_doc,
                    profiling=profiling,
                    quality_score=quality_score,
                    issues=issues,
                    sections=sections,
                )
            else:  # CSV – export issues table
                import csv
                csv_buf = io.StringIO()
                writer = csv.DictWriter(
                    csv_buf,
                    fieldnames=["severity", "issue_type", "column_name", "description",
                                "affected_rows", "affected_percentage", "recommendation"],
                )
                writer.writeheader()
                for issue in issues:
                    writer.writerow({k: issue.get(k, "") for k in writer.fieldnames})
                file_bytes = csv_buf.getvalue().encode("utf-8")

            file_path.write_bytes(file_bytes)

            await reports_col.update_one(
                {"_id": result.inserted_id},
                {"$set": {
                    "status": "ready",
                    "file_path": str(file_path),
                    "file_size": len(file_bytes),
                    "completed_at": datetime.now(timezone.utc),
                    "updated_at": datetime.now(timezone.utc),
                }},
            )
            status_val = "ready"
            file_size = len(file_bytes)
            completed_at = datetime.now(timezone.utc)

        except Exception as exc:
            logger.error("Report generation %s failed: %s", report_id, exc, exc_info=True)
            await reports_col.update_one(
                {"_id": result.inserted_id},
                {"$set": {"status": "failed", "error_message": str(exc), "updated_at": datetime.now(timezone.utc)}},
            )
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Report generation failed: {exc}",
            )

        return ReportResponse(
            id=report_id,
            dataset_id=request.dataset_id,
            title=title,
            format=request.format.value,
            status=status_val,
            file_path=str(file_path),
            file_size=file_size,
            sections=sections,
            created_by=user_id,
            created_at=now,
            completed_at=completed_at,
        )

    @staticmethod
    async def get_report_download(
        report_id: str,
        db: AsyncIOMotorDatabase,
    ) -> StreamingResponse:
        """Return a streaming HTTP response for the generated report file."""
        from bson import ObjectId

        reports_col = db[REPORTS]
        try:
            oid = ObjectId(report_id)
        except Exception:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid report ID")

        doc = _to_str_id(await reports_col.find_one({"_id": oid}))
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
        if doc.get("status") != "ready":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Report is not ready (status: {doc.get('status')})",
            )

        file_path = Path(doc["file_path"])
        if not file_path.exists():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Report file not found on disk",
            )

        fmt = doc.get("format", "pdf")
        media_types = {
            "pdf": "application/pdf",
            "csv": "text/csv",
            "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }
        media_type = media_types.get(fmt, "application/octet-stream")

        file_bytes = file_path.read_bytes()
        return StreamingResponse(
            io.BytesIO(file_bytes),
            media_type=media_type,
            headers={"Content-Disposition": f'attachment; filename="{file_path.name}"'},
        )

    @staticmethod
    async def list_reports(
        user_id: str,
        db: AsyncIOMotorDatabase,
        dataset_id: Optional[str] = None,
        skip: int = 0,
        limit: int = 50,
    ) -> tuple:
        """Return (items, total) for reports created by this user."""
        from bson import ObjectId
        reports_col = db[REPORTS]
        filt: Dict[str, Any] = {"created_by": user_id}
        if dataset_id:
            filt["dataset_id"] = dataset_id
        total = await reports_col.count_documents(filt)
        cursor = reports_col.find(filt).sort("created_at", -1).skip(skip).limit(limit)
        docs = await cursor.to_list(length=limit)
        items = []
        for doc in docs:
            doc = _to_str_id(doc)
            items.append(ReportResponse(
                id=doc["id"],
                dataset_id=doc["dataset_id"],
                title=doc.get("title", ""),
                format=doc["format"],
                status=doc["status"],
                file_path=doc.get("file_path"),
                file_size=doc.get("file_size"),
                sections=doc.get("sections", []),
                created_by=doc["created_by"],
                created_at=doc["created_at"],
                completed_at=doc.get("completed_at"),
            ))
        return items, total

    @staticmethod
    async def delete_report(report_id: str, user_id: str, db: AsyncIOMotorDatabase) -> None:
        """Delete a report record and its file from disk."""
        from bson import ObjectId
        reports_col = db[REPORTS]
        try:
            oid = ObjectId(report_id)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid report ID")
        doc = _to_str_id(await reports_col.find_one({"_id": oid}))
        if not doc:
            raise HTTPException(status_code=404, detail="Report not found")
        if doc.get("file_path"):
            try:
                Path(doc["file_path"]).unlink(missing_ok=True)
            except Exception:
                pass
        await reports_col.delete_one({"_id": oid})

    @staticmethod
    async def get_report(report_id: str, db: AsyncIOMotorDatabase) -> ReportResponse:
        """Return a report metadata document."""
        from bson import ObjectId
        reports_col = db[REPORTS]
        try:
            oid = ObjectId(report_id)
        except Exception:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid report ID")

        doc = _to_str_id(await reports_col.find_one({"_id": oid}))
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")

        return ReportResponse(
            id=doc["id"],
            dataset_id=doc["dataset_id"],
            title=doc["title"],
            format=doc["format"],
            status=doc["status"],
            file_path=doc.get("file_path"),
            file_size=doc.get("file_size"),
            sections=doc.get("sections", []),
            created_by=doc["created_by"],
            created_at=doc["created_at"],
            completed_at=doc.get("completed_at"),
        )
