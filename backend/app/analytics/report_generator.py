"""
DataGuard – Report Generator
Produces PDF, Excel, and CSV quality reports.
"""

from __future__ import annotations

import csv
import datetime
import os
from typing import Any

import pandas as pd


# ------------------------------------------------------------------ #
# Lazy imports for optional heavy dependencies                         #
# ------------------------------------------------------------------ #

def _get_reportlab():
    try:
        from reportlab.lib.pagesizes import letter, A4
        from reportlab.lib import colors
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import inch
        from reportlab.platypus import (
            SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
        )
        from reportlab.lib.enums import TA_CENTER, TA_LEFT
        return {
            "letter": letter, "A4": A4, "colors": colors,
            "getSampleStyleSheet": getSampleStyleSheet,
            "ParagraphStyle": ParagraphStyle, "inch": inch,
            "SimpleDocTemplate": SimpleDocTemplate, "Paragraph": Paragraph,
            "Spacer": Spacer, "Table": Table, "TableStyle": TableStyle,
            "HRFlowable": HRFlowable, "TA_CENTER": TA_CENTER, "TA_LEFT": TA_LEFT,
        }
    except ImportError as exc:
        raise ImportError(
            "reportlab is required for PDF generation. "
            "Install it with: pip install reportlab"
        ) from exc


def _get_openpyxl():
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
        from openpyxl.utils import get_column_letter
        return {
            "openpyxl": openpyxl,
            "Font": Font, "PatternFill": PatternFill,
            "Alignment": Alignment, "Border": Border, "Side": Side,
            "get_column_letter": get_column_letter,
        }
    except ImportError as exc:
        raise ImportError(
            "openpyxl is required for Excel generation. "
            "Install it with: pip install openpyxl"
        ) from exc


class ReportGenerator:
    """Generate quality reports in PDF, Excel, and CSV formats."""

    # ------------------------------------------------------------------ #
    # PDF                                                                  #
    # ------------------------------------------------------------------ #

    def generate_pdf(
        self,
        dataset_info: dict,
        profiling: dict,
        quality_issues: list,
        quality_score: dict,
        output_path: str,
    ) -> str:
        """
        Create a PDF report with reportlab.

        Returns the absolute path to the generated file.
        """
        rl = _get_reportlab()
        SimpleDocTemplate = rl["SimpleDocTemplate"]
        Paragraph = rl["Paragraph"]
        Spacer = rl["Spacer"]
        Table = rl["Table"]
        TableStyle = rl["TableStyle"]
        HRFlowable = rl["HRFlowable"]
        getSampleStyleSheet = rl["getSampleStyleSheet"]
        ParagraphStyle = rl["ParagraphStyle"]
        colors = rl["colors"]
        inch = rl["inch"]
        A4 = rl["A4"]
        TA_CENTER = rl["TA_CENTER"]

        output_path = os.path.abspath(output_path)
        os.makedirs(os.path.dirname(output_path), exist_ok=True)

        doc = SimpleDocTemplate(
            output_path,
            pagesize=A4,
            rightMargin=0.75 * inch,
            leftMargin=0.75 * inch,
            topMargin=1 * inch,
            bottomMargin=0.75 * inch,
        )

        styles = getSampleStyleSheet()
        style_title = ParagraphStyle("Title", parent=styles["Title"], fontSize=22, spaceAfter=6, alignment=TA_CENTER)
        style_h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=14, spaceBefore=14, spaceAfter=6)
        style_h3 = ParagraphStyle("H3", parent=styles["Heading3"], fontSize=11, spaceBefore=8, spaceAfter=4)
        style_normal = styles["Normal"]
        style_small = ParagraphStyle("Small", parent=styles["Normal"], fontSize=8)

        story = []

        # Title
        story.append(Paragraph("DataGuard Quality Report", style_title))
        story.append(Paragraph(
            f"Generated: {datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}",
            style_small,
        ))
        story.append(HRFlowable(width="100%", thickness=1, color=colors.grey))
        story.append(Spacer(1, 0.2 * inch))

        # Dataset Info
        story.append(Paragraph("Dataset Information", style_h2))
        info_data = [["Field", "Value"]]
        for k, v in dataset_info.items():
            info_data.append([str(k), str(v)])
        info_table = Table(info_data, colWidths=[2.5 * inch, 4.5 * inch])
        info_table.setStyle(self._base_table_style(colors))
        story.append(info_table)
        story.append(Spacer(1, 0.15 * inch))

        # Schema summary
        schema = profiling.get("schema", {})
        story.append(Paragraph("Schema Overview", style_h2))
        schema_data = [
            ["Metric", "Value"],
            ["Total Rows", str(schema.get("row_count", "N/A"))],
            ["Total Columns", str(schema.get("column_count", "N/A"))],
            ["Numeric Columns", str(profiling.get("summary", {}).get("numeric_columns", "N/A"))],
            ["Categorical Columns", str(profiling.get("summary", {}).get("categorical_columns", "N/A"))],
            ["Datetime Columns", str(profiling.get("summary", {}).get("datetime_columns", "N/A"))],
            ["Total Missing %", f"{profiling.get('summary', {}).get('total_missing_pct', 0):.2f}%"],
        ]
        schema_table = Table(schema_data, colWidths=[3 * inch, 4 * inch])
        schema_table.setStyle(self._base_table_style(colors))
        story.append(schema_table)
        story.append(Spacer(1, 0.15 * inch))

        # Quality Score
        story.append(Paragraph("Quality Score Summary", style_h2))
        overall = quality_score.get("overall_score", 0)
        label = quality_score.get("label", "N/A")
        story.append(Paragraph(
            f"<b>Overall Score: {overall:.1f} / 100 — {label}</b>",
            style_normal,
        ))
        story.append(Spacer(1, 0.08 * inch))

        dim_data = [["Dimension", "Score", "Weight", "Available"]]
        for dim_name, dim_info in quality_score.get("dimensions", {}).items():
            score_str = f"{dim_info['score']:.1f}" if dim_info.get("score") is not None else "N/A"
            avail_str = "Yes" if dim_info.get("available") else "No"
            dim_data.append([
                dim_name.capitalize(),
                score_str,
                f"{dim_info.get('weight', 0) * 100:.0f}%",
                avail_str,
            ])
        dim_table = Table(dim_data, colWidths=[2.5 * inch, 1.5 * inch, 1.5 * inch, 1.5 * inch])
        dim_table.setStyle(self._base_table_style(colors))
        story.append(dim_table)
        story.append(Spacer(1, 0.15 * inch))

        # Issues / Findings
        story.append(Paragraph("Quality Issues", style_h2))
        if not quality_issues:
            story.append(Paragraph("No quality issues found.", style_normal))
        else:
            issues_data = [["Rule ID", "Column", "Severity", "Count", "Recommendation"]]
            for issue in quality_issues:
                rec = issue.get("recommendation", "")
                if len(rec) > 80:
                    rec = rec[:77] + "..."
                issues_data.append([
                    str(issue.get("rule_id", "")),
                    str(issue.get("column", "")),
                    str(issue.get("severity", "")),
                    str(issue.get("count", "")),
                    Paragraph(rec, style_small),
                ])
            col_widths = [1.2 * inch, 1.2 * inch, 0.8 * inch, 0.6 * inch, 3.2 * inch]
            issues_table = Table(issues_data, colWidths=col_widths, repeatRows=1)
            issues_table.setStyle(self._base_table_style(colors))
            story.append(issues_table)
        story.append(Spacer(1, 0.15 * inch))

        # Methodology
        story.append(Paragraph("Methodology", style_h2))
        method_text = (
            "DataGuard evaluates data quality across up to six dimensions: "
            "Completeness, Uniqueness, Validity, Consistency, Accuracy, and Timeliness. "
            "The overall score is a weighted average of measurable dimensions only. "
            f"Methodology version: {quality_score.get('methodology_version', '1.0')}."
        )
        story.append(Paragraph(method_text, style_normal))

        doc.build(story)
        return output_path

    # ------------------------------------------------------------------ #
    # Excel                                                                #
    # ------------------------------------------------------------------ #

    def generate_excel(
        self,
        dataset_info: dict,
        profiling: dict,
        quality_issues: list,
        quality_score: dict,
        output_path: str,
    ) -> str:
        """
        Create a multi-sheet Excel report with openpyxl.

        Returns the absolute path to the generated file.
        """
        xl = _get_openpyxl()
        openpyxl = xl["openpyxl"]
        Font = xl["Font"]
        PatternFill = xl["PatternFill"]
        Alignment = xl["Alignment"]
        get_column_letter = xl["get_column_letter"]

        output_path = os.path.abspath(output_path)
        os.makedirs(os.path.dirname(output_path), exist_ok=True)

        wb = openpyxl.Workbook()

        # ---- Summary sheet ------------------------------------------- #
        ws_summary = wb.active
        ws_summary.title = "Summary"
        self._xl_write_header(ws_summary, "DataGuard Quality Report", Font, PatternFill, Alignment)
        row = 3
        ws_summary.cell(row, 1, "Dataset Information").font = Font(bold=True, size=12)
        row += 1
        for k, v in dataset_info.items():
            ws_summary.cell(row, 1, str(k))
            ws_summary.cell(row, 2, str(v))
            row += 1
        row += 1
        schema = profiling.get("schema", {})
        ws_summary.cell(row, 1, "Schema").font = Font(bold=True, size=12)
        row += 1
        for label, val in [
            ("Rows", schema.get("row_count", "N/A")),
            ("Columns", schema.get("column_count", "N/A")),
            ("Total Missing %", f"{profiling.get('summary', {}).get('total_missing_pct', 0):.2f}%"),
        ]:
            ws_summary.cell(row, 1, label)
            ws_summary.cell(row, 2, str(val))
            row += 1
        row += 1
        ws_summary.cell(row, 1, "Overall Quality Score").font = Font(bold=True, size=12)
        row += 1
        ws_summary.cell(row, 1, "Score")
        ws_summary.cell(row, 2, quality_score.get("overall_score", 0))
        row += 1
        ws_summary.cell(row, 1, "Label")
        ws_summary.cell(row, 2, quality_score.get("label", "N/A"))

        # ---- Issues sheet ------------------------------------------- #
        ws_issues = wb.create_sheet("Issues")
        headers = ["Rule ID", "Column", "Severity", "Count", "Recommendation"]
        for col_idx, h in enumerate(headers, 1):
            cell = ws_issues.cell(1, col_idx, h)
            cell.font = Font(bold=True)
            cell.fill = PatternFill("solid", fgColor="4F81BD")
            cell.font = Font(bold=True, color="FFFFFF")
        for row_idx, issue in enumerate(quality_issues, 2):
            ws_issues.cell(row_idx, 1, str(issue.get("rule_id", "")))
            ws_issues.cell(row_idx, 2, str(issue.get("column", "")))
            ws_issues.cell(row_idx, 3, str(issue.get("severity", "")))
            ws_issues.cell(row_idx, 4, issue.get("count", 0))
            ws_issues.cell(row_idx, 5, str(issue.get("recommendation", "")))
        # Auto-width
        for col in ws_issues.columns:
            max_len = max((len(str(c.value)) for c in col if c.value), default=10)
            ws_issues.column_dimensions[get_column_letter(col[0].column)].width = min(max_len + 2, 60)

        # ---- Profiling sheet ---------------------------------------- #
        ws_prof = wb.create_sheet("Profiling")
        prof_headers = [
            "Column", "Data Type", "Inferred Type", "Null Count", "Null %",
            "Unique Count", "Unique %", "Mean", "Std", "Min", "Max", "Median",
        ]
        for col_idx, h in enumerate(prof_headers, 1):
            cell = ws_prof.cell(1, col_idx, h)
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill("solid", fgColor="4F81BD")

        col_profiles = profiling.get("column_profiles", {})
        for row_idx, (col_name, cp) in enumerate(col_profiles.items(), 2):
            ws_prof.cell(row_idx, 1, col_name)
            ws_prof.cell(row_idx, 2, cp.get("dtype", ""))
            ws_prof.cell(row_idx, 3, cp.get("inferred_type", ""))
            ws_prof.cell(row_idx, 4, cp.get("null_count", 0))
            ws_prof.cell(row_idx, 5, cp.get("null_pct", 0))
            ws_prof.cell(row_idx, 6, cp.get("unique_count", 0))
            ws_prof.cell(row_idx, 7, cp.get("unique_pct", 0))
            ws_prof.cell(row_idx, 8, cp.get("mean", ""))
            ws_prof.cell(row_idx, 9, cp.get("std", ""))
            ws_prof.cell(row_idx, 10, cp.get("min", ""))
            ws_prof.cell(row_idx, 11, cp.get("max", ""))
            ws_prof.cell(row_idx, 12, cp.get("median", ""))

        # ---- Score sheet -------------------------------------------- #
        ws_score = wb.create_sheet("Score")
        ws_score.cell(1, 1, "Dimension").font = Font(bold=True)
        ws_score.cell(1, 2, "Score").font = Font(bold=True)
        ws_score.cell(1, 3, "Weight").font = Font(bold=True)
        ws_score.cell(1, 4, "Available").font = Font(bold=True)
        for row_idx, (dim_name, dim_info) in enumerate(quality_score.get("dimensions", {}).items(), 2):
            ws_score.cell(row_idx, 1, dim_name.capitalize())
            ws_score.cell(row_idx, 2, dim_info.get("score") if dim_info.get("score") is not None else "N/A")
            ws_score.cell(row_idx, 3, dim_info.get("weight", 0))
            ws_score.cell(row_idx, 4, "Yes" if dim_info.get("available") else "No")

        ws_score.cell(len(quality_score.get("dimensions", {})) + 3, 1, "Overall Score").font = Font(bold=True)
        ws_score.cell(len(quality_score.get("dimensions", {})) + 3, 2, quality_score.get("overall_score", 0))
        ws_score.cell(len(quality_score.get("dimensions", {})) + 4, 1, "Label").font = Font(bold=True)
        ws_score.cell(len(quality_score.get("dimensions", {})) + 4, 2, quality_score.get("label", "N/A"))

        wb.save(output_path)
        return output_path

    # ------------------------------------------------------------------ #
    # CSV                                                                  #
    # ------------------------------------------------------------------ #

    def generate_csv(self, quality_issues: list, output_path: str) -> str:
        """
        Write all issues to a flat CSV file.

        Returns the absolute path to the generated file.
        """
        output_path = os.path.abspath(output_path)
        os.makedirs(os.path.dirname(output_path), exist_ok=True)

        fieldnames = ["rule_id", "column", "severity", "count", "recommendation"]

        with open(output_path, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=fieldnames, extrasaction="ignore")
            writer.writeheader()
            for issue in quality_issues:
                writer.writerow(
                    {
                        "rule_id": issue.get("rule_id", ""),
                        "column": issue.get("column", ""),
                        "severity": issue.get("severity", ""),
                        "count": issue.get("count", ""),
                        "recommendation": issue.get("recommendation", ""),
                    }
                )

        return output_path

    # ------------------------------------------------------------------ #
    # Helpers                                                              #
    # ------------------------------------------------------------------ #

    @staticmethod
    def _base_table_style(colors):
        from reportlab.platypus import TableStyle
        return TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4F81BD")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#DCE6F1")]),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 4),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
            ]
        )

    @staticmethod
    def _xl_write_header(ws, title: str, Font, PatternFill, Alignment):
        ws.merge_cells("A1:F1")
        cell = ws.cell(1, 1, title)
        cell.font = Font(bold=True, size=16, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="1F497D")
        cell.alignment = Alignment(horizontal="center", vertical="center")
        ws.row_dimensions[1].height = 30
