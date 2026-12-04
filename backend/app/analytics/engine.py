"""
DataGuard – Analysis Engine
Orchestrates all analytics modules into a unified analysis pipeline.
"""

from __future__ import annotations

import datetime
import os
import time
from typing import Any

import pandas as pd

from .profiler import DatasetProfiler
from .missing_values import MissingValueAnalyzer
from .duplicates import DuplicateDetector
from .range_validator import RangeValidator
from .category_checker import CategoryConsistencyChecker
from .outlier_engine import OutlierEngine
from .quality_scorer import QualityScorer


class AnalysisEngine:
    """Main orchestrator that coordinates all DataGuard analytics components."""

    ENGINE_VERSION = "1.0.0"

    # ------------------------------------------------------------------ #
    # Initialisation                                                       #
    # ------------------------------------------------------------------ #

    def __init__(self):
        self.profiler = DatasetProfiler()
        self.missing_analyzer = MissingValueAnalyzer()
        self.duplicate_detector = DuplicateDetector()
        self.range_validator = RangeValidator()
        self.category_checker = CategoryConsistencyChecker()
        self.outlier_engine = OutlierEngine()
        self.quality_scorer = QualityScorer()

    # ------------------------------------------------------------------ #
    # Data loading                                                         #
    # ------------------------------------------------------------------ #

    def load_dataset(self, file_path: str, file_type: str) -> pd.DataFrame:
        """
        Load a dataset from disk into a pandas DataFrame.

        Parameters
        ----------
        file_path : str
            Absolute or relative path to the dataset file.
        file_type : str
            One of 'csv', 'xlsx', 'xls', 'json'.

        Returns
        -------
        pd.DataFrame

        Raises
        ------
        FileNotFoundError
            If the file does not exist.
        ValueError
            If the file_type is unsupported.
        """
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"Dataset file not found: {file_path}")

        ft = file_type.lower().lstrip(".")

        if ft == "csv":
            df = self._load_csv(file_path)
        elif ft in ("xlsx", "xls"):
            df = pd.read_excel(file_path, engine="openpyxl" if ft == "xlsx" else "xlrd")
        elif ft == "json":
            df = self._load_json(file_path)
        else:
            raise ValueError(
                f"Unsupported file_type '{file_type}'. "
                "Supported types: csv, xlsx, xls, json."
            )

        return df

    def _load_csv(self, file_path: str) -> pd.DataFrame:
        """Try to load CSV with automatic encoding detection."""
        for encoding in ("utf-8", "utf-8-sig", "latin-1", "cp1252"):
            try:
                return pd.read_csv(file_path, encoding=encoding, low_memory=False)
            except (UnicodeDecodeError, pd.errors.ParserError):
                continue
        # Last resort: ignore bad bytes
        return pd.read_csv(file_path, encoding="utf-8", errors="replace", low_memory=False)

    def _load_json(self, file_path: str) -> pd.DataFrame:
        """Load JSON: handles both records array and dict-of-lists formats."""
        try:
            return pd.read_json(file_path, orient="records")
        except ValueError:
            pass
        try:
            return pd.read_json(file_path)
        except ValueError as exc:
            raise ValueError(f"Unable to parse JSON file '{file_path}': {exc}") from exc

    # ------------------------------------------------------------------ #
    # Full analysis                                                        #
    # ------------------------------------------------------------------ #

    def run_full_analysis(
        self,
        file_path: str,
        file_type: str,
        rules: list | None = None,
    ) -> dict:
        """
        Run all analytics modules and return a complete results dict.

        Parameters
        ----------
        file_path : str
        file_type : str
        rules : list[dict] | None
            Optional validation rules for RangeValidator.

        Returns
        -------
        dict
        """
        start_ts = time.monotonic()
        df = self.load_dataset(file_path, file_type)

        # --- Run all modules ------------------------------------------ #
        profiling = self.profiler.profile(df)
        missing = self.missing_analyzer.analyze(df)
        duplicates = self.duplicate_detector.detect(df)
        range_violations = self.range_validator.validate(df, rules or [])
        category_issues = self.category_checker.check(df)
        outliers = self.outlier_engine.detect(df)

        quality_score = self.quality_scorer.calculate_score(
            profiling=profiling,
            missing=missing,
            duplicates=duplicates,
            range_violations=range_violations,
            category_issues=category_issues,
            outliers=outliers,
        )

        # Flatten all findings into a single issues list
        all_findings = (
            missing.get("findings", [])
            + duplicates.get("findings", [])
            + range_violations.get("findings", [])
            + category_issues.get("findings", [])
            + outliers.get("findings", [])
        )

        elapsed = round(time.monotonic() - start_ts, 3)

        return {
            "engine_version": self.ENGINE_VERSION,
            "analysis_timestamp": datetime.datetime.utcnow().isoformat() + "Z",
            "elapsed_seconds": elapsed,
            "file_path": file_path,
            "file_type": file_type,
            "profiling": profiling,
            "missing_values": missing,
            "duplicates": duplicates,
            "range_violations": range_violations,
            "category_issues": category_issues,
            "outliers": outliers,
            "quality_score": quality_score,
            "all_findings": all_findings,
            "findings_count": len(all_findings),
        }

    # ------------------------------------------------------------------ #
    # Profiling only                                                       #
    # ------------------------------------------------------------------ #

    def run_profiling_only(self, file_path: str, file_type: str) -> dict:
        """
        Load dataset and return only the profiling result.

        Returns
        -------
        dict
        """
        df = self.load_dataset(file_path, file_type)
        profiling = self.profiler.profile(df)
        return {
            "engine_version": self.ENGINE_VERSION,
            "analysis_timestamp": datetime.datetime.utcnow().isoformat() + "Z",
            "file_path": file_path,
            "file_type": file_type,
            "profiling": profiling,
        }

    # ------------------------------------------------------------------ #
    # Quality checks (without outliers)                                   #
    # ------------------------------------------------------------------ #

    def run_quality_checks(
        self,
        file_path: str,
        file_type: str,
        rules: list | None = None,
    ) -> dict:
        """
        Run missing values, duplicate, range, and category checks, then score.

        Parameters
        ----------
        file_path : str
        file_type : str
        rules : list[dict] | None
            Validation rules for RangeValidator.

        Returns
        -------
        dict
        """
        start_ts = time.monotonic()
        df = self.load_dataset(file_path, file_type)

        profiling = self.profiler.profile(df)
        missing = self.missing_analyzer.analyze(df)
        duplicates = self.duplicate_detector.detect(df)
        range_violations = self.range_validator.validate(df, rules or [])
        category_issues = self.category_checker.check(df)

        quality_score = self.quality_scorer.calculate_score(
            profiling=profiling,
            missing=missing,
            duplicates=duplicates,
            range_violations=range_violations,
            category_issues=category_issues,
            outliers={},
        )

        all_findings = (
            missing.get("findings", [])
            + duplicates.get("findings", [])
            + range_violations.get("findings", [])
            + category_issues.get("findings", [])
        )

        elapsed = round(time.monotonic() - start_ts, 3)

        return {
            "engine_version": self.ENGINE_VERSION,
            "analysis_timestamp": datetime.datetime.utcnow().isoformat() + "Z",
            "elapsed_seconds": elapsed,
            "file_path": file_path,
            "file_type": file_type,
            "profiling": profiling,
            "missing_values": missing,
            "duplicates": duplicates,
            "range_violations": range_violations,
            "category_issues": category_issues,
            "quality_score": quality_score,
            "all_findings": all_findings,
            "findings_count": len(all_findings),
        }

    # ------------------------------------------------------------------ #
    # Outlier analysis                                                     #
    # ------------------------------------------------------------------ #

    def run_outlier_analysis(
        self,
        file_path: str,
        file_type: str,
        method: str = "iqr",
        columns: list | None = None,
    ) -> dict:
        """
        Load dataset and run outlier detection only.

        Parameters
        ----------
        file_path : str
        file_type : str
        method : str
            One of 'iqr', 'zscore', 'modified_zscore'.
        columns : list[str] | None
            Specific columns to analyse; None = auto-detect numeric.

        Returns
        -------
        dict
        """
        df = self.load_dataset(file_path, file_type)
        outliers = self.outlier_engine.detect(df, method=method, columns=columns)
        return {
            "engine_version": self.ENGINE_VERSION,
            "analysis_timestamp": datetime.datetime.utcnow().isoformat() + "Z",
            "file_path": file_path,
            "file_type": file_type,
            "outliers": outliers,
        }

    # ------------------------------------------------------------------ #
    # Convenience: analyse an already-loaded DataFrame                    #
    # ------------------------------------------------------------------ #

    def analyze_dataframe(
        self,
        df: pd.DataFrame,
        dataset_name: str = "in-memory",
        rules: list | None = None,
        run_outliers: bool = True,
    ) -> dict:
        """
        Run the full pipeline on a DataFrame that has already been loaded.

        Useful for in-process usage (e.g., from a web API handler that already
        parsed the uploaded file into a DataFrame).

        Parameters
        ----------
        df : pd.DataFrame
        dataset_name : str
            Descriptive label included in the result dict.
        rules : list[dict] | None
        run_outliers : bool
            Whether to include outlier detection (can be slow for large data).

        Returns
        -------
        dict
        """
        start_ts = time.monotonic()

        profiling = self.profiler.profile(df)
        missing = self.missing_analyzer.analyze(df)
        duplicates = self.duplicate_detector.detect(df)
        range_violations = self.range_validator.validate(df, rules or [])
        category_issues = self.category_checker.check(df)
        outliers = self.outlier_engine.detect(df) if run_outliers else {}

        quality_score = self.quality_scorer.calculate_score(
            profiling=profiling,
            missing=missing,
            duplicates=duplicates,
            range_violations=range_violations,
            category_issues=category_issues,
            outliers=outliers,
        )

        all_findings = (
            missing.get("findings", [])
            + duplicates.get("findings", [])
            + range_violations.get("findings", [])
            + category_issues.get("findings", [])
            + (outliers.get("findings", []) if run_outliers else [])
        )

        elapsed = round(time.monotonic() - start_ts, 3)

        return {
            "engine_version": self.ENGINE_VERSION,
            "analysis_timestamp": datetime.datetime.utcnow().isoformat() + "Z",
            "elapsed_seconds": elapsed,
            "dataset_name": dataset_name,
            "profiling": profiling,
            "missing_values": missing,
            "duplicates": duplicates,
            "range_violations": range_violations,
            "category_issues": category_issues,
            "outliers": outliers,
            "quality_score": quality_score,
            "all_findings": all_findings,
            "findings_count": len(all_findings),
        }
