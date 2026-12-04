"""
DataGuard – Missing Value Analyzer
Detects null/NaN, empty strings, and whitespace-only values in a DataFrame.
"""

from __future__ import annotations

import pandas as pd


class MissingValueAnalyzer:
    """Analyse missing/empty/whitespace values in a DataFrame."""

    # ------------------------------------------------------------------ #
    # Public API                                                           #
    # ------------------------------------------------------------------ #

    def analyze(self, df: pd.DataFrame) -> dict:
        """
        Return a structured report of all missing-value issues.

        Parameters
        ----------
        df : pd.DataFrame
            The dataset to inspect.

        Returns
        -------
        dict with keys:
            total_missing, missing_pct, columns, findings
        """
        if df.empty:
            return self._empty_result()

        total_rows = len(df)
        columns_report: list[dict] = []
        findings: list[dict] = []

        for col in df.columns:
            series = df[col]
            null_count = int(series.isna().sum())
            empty_count = 0
            whitespace_count = 0

            if series.dtype == object or pd.api.types.is_string_dtype(series):
                str_series = series.astype(str)
                # Only look at non-NaN rows for string checks
                not_null_mask = series.notna()
                str_not_null = series[not_null_mask].astype(str)
                empty_count = int((str_not_null == "").sum())
                whitespace_count = int(
                    (str_not_null.str.strip() == "").sum() - empty_count
                )
                whitespace_count = max(0, whitespace_count)

            total_missing_col = null_count + empty_count + whitespace_count
            missing_pct_col = round(total_missing_col / total_rows * 100, 4) if total_rows else 0.0

            # Collect affected row indices (up to 100 for performance)
            affected_mask = series.isna()
            if series.dtype == object or pd.api.types.is_string_dtype(series):
                not_null_mask = series.notna()
                str_not_null = series[not_null_mask].astype(str)
                empty_or_ws_mask = not_null_mask & (
                    series.astype(str).str.strip() == ""
                )
                affected_mask = affected_mask | empty_or_ws_mask

            affected_rows = [int(i) for i in df.index[affected_mask].tolist()[:100]]

            col_entry = {
                "col": col,
                "null_count": null_count,
                "empty_count": empty_count,
                "whitespace_count": whitespace_count,
                "total_missing": total_missing_col,
                "missing_pct": missing_pct_col,
                "affected_rows": affected_rows,
            }
            columns_report.append(col_entry)

            if total_missing_col > 0:
                severity = self._severity(missing_pct_col)
                findings.append(
                    {
                        "rule_id": "MISSING_VALUE",
                        "column": col,
                        "severity": severity,
                        "count": total_missing_col,
                        "null_count": null_count,
                        "empty_count": empty_count,
                        "whitespace_count": whitespace_count,
                        "affected_rows": affected_rows,
                        "recommendation": self._recommendation(
                            col, missing_pct_col, null_count, empty_count, whitespace_count
                        ),
                    }
                )

        # Aggregate totals
        total_missing = sum(c["total_missing"] for c in columns_report)
        total_cells = total_rows * len(df.columns) if df.columns.size else 1
        missing_pct = round(total_missing / total_cells * 100, 4) if total_cells else 0.0

        return {
            "total_missing": total_missing,
            "missing_pct": missing_pct,
            "columns": columns_report,
            "findings": findings,
        }

    # ------------------------------------------------------------------ #
    # Helpers                                                              #
    # ------------------------------------------------------------------ #

    @staticmethod
    def _severity(missing_pct: float) -> str:
        if missing_pct >= 30:
            return "high"
        if missing_pct >= 10:
            return "medium"
        return "low"

    @staticmethod
    def _recommendation(
        col: str,
        missing_pct: float,
        null_count: int,
        empty_count: int,
        whitespace_count: int,
    ) -> str:
        parts: list[str] = []
        if null_count:
            parts.append(f"{null_count} null value(s)")
        if empty_count:
            parts.append(f"{empty_count} empty string(s)")
        if whitespace_count:
            parts.append(f"{whitespace_count} whitespace-only string(s)")
        issue_desc = ", ".join(parts)

        if missing_pct >= 50:
            return (
                f"Column '{col}' has {missing_pct:.1f}% missing data ({issue_desc}). "
                "Consider dropping this column or collecting more complete data."
            )
        if missing_pct >= 20:
            return (
                f"Column '{col}' has {missing_pct:.1f}% missing data ({issue_desc}). "
                "Investigate data collection issues. Imputation may introduce bias."
            )
        return (
            f"Column '{col}' has {missing_pct:.1f}% missing data ({issue_desc}). "
            "Consider imputing with mean/median/mode or using a sentinel value."
        )

    @staticmethod
    def _empty_result() -> dict:
        return {
            "total_missing": 0,
            "missing_pct": 0.0,
            "columns": [],
            "findings": [],
        }
