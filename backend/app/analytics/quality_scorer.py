"""
DataGuard – Quality Scorer
Computes a composite data quality score across six DQ dimensions.
"""

from __future__ import annotations

from typing import Any


class QualityScorer:
    """Calculate an overall data quality score from individual analysis results."""

    METHODOLOGY_VERSION = "1.0"

    DEFAULT_WEIGHTS: dict[str, float] = {
        "completeness": 0.25,
        "uniqueness": 0.20,
        "validity": 0.20,
        "consistency": 0.15,
        "accuracy": 0.10,
        "timeliness": 0.10,
    }

    # ------------------------------------------------------------------ #
    # Public API                                                           #
    # ------------------------------------------------------------------ #

    def calculate_score(
        self,
        profiling: dict,
        missing: dict,
        duplicates: dict,
        range_violations: dict,
        category_issues: dict,
        outliers: dict,
        weights: dict | None = None,
    ) -> dict:
        """
        Compute an overall quality score.

        Parameters
        ----------
        profiling : dict       – output of DatasetProfiler.profile()
        missing : dict         – output of MissingValueAnalyzer.analyze()
        duplicates : dict      – output of DuplicateDetector.detect()
        range_violations : dict – output of RangeValidator.validate()
        category_issues : dict – output of CategoryConsistencyChecker.check()
        outliers : dict        – output of OutlierEngine.detect()
        weights : dict | None  – optional custom weight overrides

        Returns
        -------
        dict with keys:
            overall_score, label, dimensions, methodology_version, sample_size, coverage
        """
        effective_weights = {**self.DEFAULT_WEIGHTS, **(weights or {})}

        row_count: int = profiling.get("schema", {}).get("row_count", 0)
        col_count: int = profiling.get("schema", {}).get("column_count", 0)
        total_cells = row_count * col_count if col_count else 1

        # ---- Dimension scores ---------------------------------------- #

        # Completeness: (1 - missing_pct/100) * 100
        missing_pct = missing.get("missing_pct", 0.0)
        completeness_score = max(0.0, (1.0 - missing_pct / 100.0) * 100.0)

        # Uniqueness: (1 - duplicate_pct/100) * 100
        dup_pct = duplicates.get("duplicate_pct", 0.0)
        uniqueness_score = max(0.0, (1.0 - dup_pct / 100.0) * 100.0)

        # Validity: based on range violations
        total_violations = range_violations.get("total_violations", 0)
        if total_cells > 0 and total_violations > 0:
            violation_pct = (total_violations / total_cells) * 100.0
        else:
            violation_pct = 0.0
        validity_score = max(0.0, (1.0 - violation_pct / 100.0) * 100.0)

        # Consistency: based on category issues
        # Sum affected counts from all findings
        cat_findings = category_issues.get("findings", [])
        total_cat_affected = sum(f.get("count", 0) for f in cat_findings)
        if row_count > 0 and total_cat_affected > 0:
            cat_issue_pct = (total_cat_affected / (row_count * max(col_count, 1))) * 100.0
        else:
            cat_issue_pct = 0.0
        consistency_score = max(0.0, (1.0 - cat_issue_pct / 100.0) * 100.0)

        # Accuracy and Timeliness: not measurable without reference data
        accuracy_score = None
        timeliness_score = None

        # ---- Dimension registry -------------------------------------- #
        dimensions: dict[str, dict] = {
            "completeness": {
                "score": round(completeness_score, 2),
                "weight": effective_weights.get("completeness", 0.25),
                "available": True,
                "detail": {
                    "missing_pct": round(missing_pct, 4),
                    "total_missing": missing.get("total_missing", 0),
                },
            },
            "uniqueness": {
                "score": round(uniqueness_score, 2),
                "weight": effective_weights.get("uniqueness", 0.20),
                "available": True,
                "detail": {
                    "duplicate_pct": round(dup_pct, 4),
                    "total_duplicate_rows": duplicates.get("total_duplicate_rows", 0),
                },
            },
            "validity": {
                "score": round(validity_score, 2),
                "weight": effective_weights.get("validity", 0.20),
                "available": True,
                "detail": {
                    "total_violations": total_violations,
                    "violation_pct": round(violation_pct, 4),
                },
            },
            "consistency": {
                "score": round(consistency_score, 2),
                "weight": effective_weights.get("consistency", 0.15),
                "available": True,
                "detail": {
                    "total_category_issues": total_cat_affected,
                    "category_issue_pct": round(cat_issue_pct, 4),
                },
            },
            "accuracy": {
                "score": accuracy_score,
                "weight": effective_weights.get("accuracy", 0.10),
                "available": False,
                "detail": {"reason": "Not measurable without reference/ground-truth data."},
            },
            "timeliness": {
                "score": timeliness_score,
                "weight": effective_weights.get("timeliness", 0.10),
                "available": False,
                "detail": {"reason": "Not measurable without timestamp/freshness context."},
            },
        }

        # ---- Weighted overall score ---------------------------------- #
        overall_score, available_weight = self._compute_overall(dimensions)
        label = self._score_label(overall_score)

        # ---- Coverage ------------------------------------------------ #
        coverage = {
            "row_count": row_count,
            "column_count": col_count,
            "total_cells": total_cells,
            "available_dimensions": sum(1 for d in dimensions.values() if d["available"]),
            "total_dimensions": len(dimensions),
            "effective_weight_sum": round(available_weight, 4),
        }

        return {
            "overall_score": round(overall_score, 2),
            "label": label,
            "dimensions": dimensions,
            "methodology_version": self.METHODOLOGY_VERSION,
            "sample_size": row_count,
            "coverage": coverage,
        }

    # ------------------------------------------------------------------ #
    # Helpers                                                              #
    # ------------------------------------------------------------------ #

    @staticmethod
    def _compute_overall(dimensions: dict) -> tuple[float, float]:
        """Weighted average across available dimensions only."""
        weighted_sum = 0.0
        available_weight = 0.0
        for dim_data in dimensions.values():
            if not dim_data["available"] or dim_data["score"] is None:
                continue
            w = dim_data["weight"]
            s = dim_data["score"]
            weighted_sum += w * s
            available_weight += w

        if available_weight == 0:
            return 0.0, 0.0

        return weighted_sum / available_weight, available_weight

    @staticmethod
    def _score_label(score: float) -> str:
        if score >= 90:
            return "Excellent"
        if score >= 75:
            return "Good"
        if score >= 60:
            return "Needs Attention"
        return "Poor"
