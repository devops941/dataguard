"""
DataGuard – Outlier Engine
Detects statistical outliers using IQR, Z-score, or Modified Z-score methods.
"""

from __future__ import annotations

import math

import numpy as np
import pandas as pd


class OutlierEngine:
    """Detect outliers in numeric columns of a DataFrame."""

    SUPPORTED_METHODS = {"iqr", "zscore", "modified_zscore"}
    MIN_SAMPLE_SIZE = 10

    # Default thresholds per method
    DEFAULT_THRESHOLDS = {
        "iqr": 1.5,
        "zscore": 3.0,
        "modified_zscore": 3.5,
    }

    # ------------------------------------------------------------------ #
    # Public API                                                           #
    # ------------------------------------------------------------------ #

    def detect(
        self,
        df: pd.DataFrame,
        method: str = "iqr",
        threshold: float | None = None,
        columns: list | None = None,
    ) -> dict:
        """
        Detect outliers in *df*.

        Parameters
        ----------
        df : pd.DataFrame
        method : str
            One of 'iqr', 'zscore', 'modified_zscore'.
        threshold : float | None
            Override default threshold for the chosen method.
        columns : list[str] | None
            Columns to analyse. If None, auto-detect numeric columns.

        Returns
        -------
        dict with keys:
            method, threshold, columns_analyzed, total_flagged, findings
        """
        if df.empty:
            return self._empty_result(method, threshold or self.DEFAULT_THRESHOLDS.get(method, 1.5))

        method = method.lower()
        if method not in self.SUPPORTED_METHODS:
            method = "iqr"

        effective_threshold = threshold if threshold is not None else self.DEFAULT_THRESHOLDS[method]

        # Select columns to analyse
        if columns:
            target_cols = [c for c in columns if c in df.columns and pd.api.types.is_numeric_dtype(df[c])]
        else:
            target_cols = self._auto_select_numeric(df)

        findings: list[dict] = []
        for col in target_cols:
            finding = self._analyze_column(df, col, method, effective_threshold)
            if finding:
                findings.append(finding)

        total_flagged = sum(f["flagged_count"] for f in findings)

        return {
            "method": method,
            "threshold": effective_threshold,
            "columns_analyzed": len(target_cols),
            "total_flagged": total_flagged,
            "findings": findings,
        }

    # ------------------------------------------------------------------ #
    # Column selection                                                     #
    # ------------------------------------------------------------------ #

    def _auto_select_numeric(self, df: pd.DataFrame) -> list[str]:
        """Return numeric columns that are not pure-identifier (all unique) columns."""
        result: list[str] = []
        total_rows = len(df)
        for col in df.columns:
            if not pd.api.types.is_numeric_dtype(df[col]):
                continue
            unique_count = df[col].nunique(dropna=True)
            # Skip columns where every value is unique (likely an ID column)
            if unique_count == total_rows and total_rows > 1:
                continue
            result.append(col)
        return result

    # ------------------------------------------------------------------ #
    # Per-column analysis                                                  #
    # ------------------------------------------------------------------ #

    def _analyze_column(
        self, df: pd.DataFrame, col: str, method: str, threshold: float
    ) -> dict | None:
        raw_series = df[col]
        # Replace infinite values with NaN
        series = pd.to_numeric(raw_series, errors="coerce").replace([np.inf, -np.inf], np.nan)
        clean = series.dropna()

        # Skip if too few data points
        if len(clean) < self.MIN_SAMPLE_SIZE:
            return None

        # Skip constant columns
        if clean.std() == 0:
            return None

        if method == "iqr":
            flagged_rows, lower_bound, upper_bound, scores = self._iqr_method(clean, threshold, series, df.index)
        elif method == "zscore":
            flagged_rows, lower_bound, upper_bound, scores = self._zscore_method(clean, threshold, series, df.index)
        elif method == "modified_zscore":
            flagged_rows, lower_bound, upper_bound, scores = self._modified_zscore_method(clean, threshold, series, df.index)
        else:
            return None

        flagged_count = len(flagged_rows)
        if flagged_count == 0:
            return None

        total = len(df)
        flagged_pct = round(flagged_count / total * 100, 4)
        severity = "high" if flagged_pct >= 10 else ("medium" if flagged_pct >= 2 else "low")

        return {
            "column": col,
            "method": method,
            "threshold": threshold,
            "flagged_count": flagged_count,
            "flagged_pct": flagged_pct,
            "flagged_rows": flagged_rows[:100],  # cap payload
            "lower_bound": round(float(lower_bound), 6) if lower_bound is not None else None,
            "upper_bound": round(float(upper_bound), 6) if upper_bound is not None else None,
            "severity": severity,
            "recommendation": (
                f"Column '{col}' has {flagged_count} potential outlier(s) ({flagged_pct:.2f}%) "
                f"detected by {method.upper()} method (threshold={threshold}). "
                "Investigate whether these are data errors or legitimate extreme values."
            ),
        }

    # ------------------------------------------------------------------ #
    # Detection methods                                                    #
    # ------------------------------------------------------------------ #

    def _iqr_method(
        self,
        clean: pd.Series,
        multiplier: float,
        full_series: pd.Series,
        index: pd.Index,
    ) -> tuple[list[dict], float, float, dict]:
        q1 = float(clean.quantile(0.25))
        q3 = float(clean.quantile(0.75))
        iqr = q3 - q1
        lower = q1 - multiplier * iqr
        upper = q3 + multiplier * iqr

        flagged_mask = (full_series < lower) | (full_series > upper)
        flagged_rows = self._build_flagged_rows(full_series, flagged_mask, index, "iqr_fence_distance")
        return flagged_rows, lower, upper, {}

    def _zscore_method(
        self,
        clean: pd.Series,
        threshold: float,
        full_series: pd.Series,
        index: pd.Index,
    ) -> tuple[list[dict], float, float, dict]:
        mean = float(clean.mean())
        std = float(clean.std())
        if std == 0:
            return [], mean, mean, {}

        z_scores = (full_series - mean) / std
        flagged_mask = z_scores.abs() > threshold

        lower = mean - threshold * std
        upper = mean + threshold * std

        flagged_rows = self._build_flagged_rows(full_series, flagged_mask, index, "zscore", z_scores)
        return flagged_rows, lower, upper, {}

    def _modified_zscore_method(
        self,
        clean: pd.Series,
        threshold: float,
        full_series: pd.Series,
        index: pd.Index,
    ) -> tuple[list[dict], float, float, dict]:
        median = float(clean.median())
        mad = float((clean - median).abs().median())

        if mad == 0:
            # Fall back to mean-abs-deviation when MAD is 0
            mad = float((clean - median).abs().mean())
        if mad == 0:
            return [], None, None, {}

        modified_z = 0.6745 * (full_series - median) / mad
        flagged_mask = modified_z.abs() > threshold

        lower = median - (threshold * mad / 0.6745)
        upper = median + (threshold * mad / 0.6745)

        flagged_rows = self._build_flagged_rows(full_series, flagged_mask, index, "modified_zscore", modified_z)
        return flagged_rows, lower, upper, {}

    # ------------------------------------------------------------------ #
    # Helpers                                                              #
    # ------------------------------------------------------------------ #

    def _build_flagged_rows(
        self,
        series: pd.Series,
        mask: pd.Series,
        index: pd.Index,
        score_label: str,
        scores: pd.Series | None = None,
    ) -> list[dict]:
        flagged: list[dict] = []
        for idx in index[mask]:
            val = series.loc[idx]
            score = float(scores.loc[idx]) if scores is not None and idx in scores.index else None
            entry: dict = {
                "row_index": int(idx),
                "value": float(val) if not (isinstance(val, float) and math.isnan(val)) else None,
            }
            if score is not None:
                entry["score"] = round(score, 6)
            flagged.append(entry)
        return flagged

    @staticmethod
    def _empty_result(method: str, threshold: float) -> dict:
        return {
            "method": method,
            "threshold": threshold,
            "columns_analyzed": 0,
            "total_flagged": 0,
            "findings": [],
        }
