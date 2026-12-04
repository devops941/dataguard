"""
DataGuard – Category Consistency Checker
Detects case inconsistencies and whitespace issues in categorical columns.
"""

from __future__ import annotations

from collections import defaultdict

import pandas as pd


class CategoryConsistencyChecker:
    """Check categorical columns for case variants and whitespace issues."""

    # Heuristic thresholds for auto-detecting categoricals
    MAX_UNIQUE_FOR_CATEGORICAL = 50
    MAX_UNIQUE_PCT_FOR_CATEGORICAL = 0.05  # 5 %

    # ------------------------------------------------------------------ #
    # Public API                                                           #
    # ------------------------------------------------------------------ #

    def check(self, df: pd.DataFrame, columns: list | None = None) -> dict:
        """
        Inspect categorical columns for consistency issues.

        Parameters
        ----------
        df : pd.DataFrame
        columns : list[str] | None
            Columns to check. If None, auto-detect categorical columns.

        Returns
        -------
        dict with keys: columns_checked, findings
        """
        if df.empty:
            return {"columns_checked": 0, "findings": []}

        if columns:
            target_cols = [c for c in columns if c in df.columns]
        else:
            target_cols = self._auto_detect_categoricals(df)

        findings: list[dict] = []
        for col in target_cols:
            col_findings = self._check_column(df, col)
            findings.extend(col_findings)

        return {
            "columns_checked": len(target_cols),
            "findings": findings,
        }

    # ------------------------------------------------------------------ #
    # Auto-detection                                                       #
    # ------------------------------------------------------------------ #

    def _auto_detect_categoricals(self, df: pd.DataFrame) -> list[str]:
        """Return columns that look categorical (string type, low cardinality)."""
        categorical: list[str] = []
        total_rows = len(df)
        for col in df.columns:
            series = df[col]
            if not (pd.api.types.is_string_dtype(series) or series.dtype == object):
                continue
            unique_count = series.nunique(dropna=True)
            if unique_count == 0:
                continue
            unique_pct = unique_count / total_rows if total_rows > 0 else 1.0
            if unique_count <= self.MAX_UNIQUE_FOR_CATEGORICAL or unique_pct <= self.MAX_UNIQUE_PCT_FOR_CATEGORICAL:
                categorical.append(col)
        return categorical

    # ------------------------------------------------------------------ #
    # Per-column checks                                                    #
    # ------------------------------------------------------------------ #

    def _check_column(self, df: pd.DataFrame, col: str) -> list[dict]:
        series = df[col].dropna().astype(str)
        if len(series) == 0:
            return []

        findings: list[dict] = []

        ws_finding = self._check_whitespace(series, col, len(df))
        if ws_finding:
            findings.append(ws_finding)

        case_finding = self._check_case_variants(series, col, len(df))
        if case_finding:
            findings.append(case_finding)

        return findings

    # ------------------------------------------------------------------ #
    # Whitespace check                                                     #
    # ------------------------------------------------------------------ #

    def _check_whitespace(self, series: pd.Series, col: str, total_rows: int) -> dict | None:
        """Detect values with leading or trailing whitespace."""
        stripped = series.str.strip()
        ws_mask = series != stripped
        affected_values = series[ws_mask].unique()

        if len(affected_values) == 0:
            return None

        count = int(ws_mask.sum())
        variants: list[dict] = []
        for val in affected_values[:20]:
            canonical = val.strip()
            freq = int((series == val).sum())
            variants.append(
                {
                    "value": val,
                    "count": freq,
                    "suggested_canonical": canonical,
                }
            )

        severity = self._severity_by_count(count, total_rows)
        return {
            "column": col,
            "issue_type": "whitespace",
            "variants": variants,
            "count": count,
            "severity": severity,
            "recommendation": (
                f"Column '{col}' has {count} value(s) with leading/trailing whitespace. "
                "Apply str.strip() to normalize these values."
            ),
        }

    # ------------------------------------------------------------------ #
    # Case-variant check                                                   #
    # ------------------------------------------------------------------ #

    def _check_case_variants(self, series: pd.Series, col: str, total_rows: int) -> dict | None:
        """Detect values that differ only by case (e.g., 'Male', 'male', 'MALE')."""
        # Group values by their lower-case canonical form
        groups: dict[str, list[str]] = defaultdict(list)
        for val in series.unique():
            key = val.strip().lower()
            groups[key].append(val)

        multi_case_groups = {k: v for k, v in groups.items() if len(v) > 1}
        if not multi_case_groups:
            return None

        variants: list[dict] = []
        total_affected = 0
        for canonical_key, raw_variants in list(multi_case_groups.items())[:30]:
            # Pick canonical: most frequent variant
            freq_map = {v: int((series == v).sum()) for v in raw_variants}
            suggested_canonical = max(freq_map, key=lambda x: freq_map[x])
            for val in raw_variants:
                cnt = freq_map[val]
                total_affected += cnt
                variants.append(
                    {
                        "value": val,
                        "count": cnt,
                        "suggested_canonical": suggested_canonical,
                    }
                )

        if not variants:
            return None

        severity = self._severity_by_count(total_affected, total_rows)
        return {
            "column": col,
            "issue_type": "case_variant",
            "variants": variants,
            "count": total_affected,
            "severity": severity,
            "recommendation": (
                f"Column '{col}' has {len(multi_case_groups)} case-variant group(s) "
                f"affecting {total_affected} row(s). Normalize to a single canonical case "
                "(e.g., str.lower() or str.title())."
            ),
        }

    # ------------------------------------------------------------------ #
    # Helpers                                                              #
    # ------------------------------------------------------------------ #

    @staticmethod
    def _severity_by_count(count: int, total: int) -> str:
        pct = count / total * 100 if total else 0
        if pct >= 20:
            return "high"
        if pct >= 5:
            return "medium"
        return "low"
