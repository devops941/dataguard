"""
DataGuard – Range / Rule Validator
Validates column values against user-defined rules.
"""

from __future__ import annotations

import re
import math
from typing import Any

import pandas as pd
import numpy as np


class RangeValidator:
    """Validate DataFrame columns against a list of rules."""

    SUPPORTED_RULE_TYPES = {"min_max", "allowed_values", "regex", "required", "type"}

    # ------------------------------------------------------------------ #
    # Public API                                                           #
    # ------------------------------------------------------------------ #

    def validate(self, df: pd.DataFrame, rules: list) -> dict:
        """
        Validate *df* against *rules*.

        Parameters
        ----------
        df : pd.DataFrame
        rules : list[dict]
            Each rule: {"column": str, "rule_type": str, "params": dict}

        Returns
        -------
        dict with keys: total_violations, findings
        """
        if df.empty or not rules:
            return {"total_violations": 0, "findings": []}

        findings: list[dict] = []

        for rule in rules:
            column = rule.get("column")
            rule_type = rule.get("rule_type")
            params = rule.get("params", {})

            if not column or column not in df.columns:
                continue
            if rule_type not in self.SUPPORTED_RULE_TYPES:
                continue

            handler = getattr(self, f"_check_{rule_type}", None)
            if handler is None:
                continue

            result = handler(df, column, params)
            if result and result["count"] > 0:
                findings.append(result)

        total_violations = sum(f["count"] for f in findings)
        return {
            "total_violations": total_violations,
            "findings": findings,
        }

    # ------------------------------------------------------------------ #
    # Rule handlers                                                        #
    # ------------------------------------------------------------------ #

    def _check_min_max(self, df: pd.DataFrame, column: str, params: dict) -> dict | None:
        """Check numeric values are within [min, max]."""
        series = pd.to_numeric(df[column], errors="coerce")
        total = len(df)

        min_val = params.get("min")
        max_val = params.get("max")

        violation_mask = pd.Series(False, index=df.index)
        if min_val is not None:
            violation_mask |= series < min_val
        if max_val is not None:
            violation_mask |= series > max_val

        # Treat NaN as not a range violation (separate missing-value concern)
        violation_mask &= series.notna()

        affected_rows = [int(i) for i in df.index[violation_mask].tolist()[:100]]
        count = int(violation_mask.sum())
        if count == 0:
            return None

        threshold_desc = self._range_desc(min_val, max_val)
        severity = self._severity_by_pct(count / total * 100)

        return {
            "rule_id": "RANGE_VIOLATION",
            "column": column,
            "rule_type": "min_max",
            "severity": severity,
            "count": count,
            "affected_rows": affected_rows,
            "threshold": threshold_desc,
            "params": params,
            "recommendation": (
                f"Column '{column}' has {count} value(s) outside the expected range "
                f"{threshold_desc}. Investigate data entry errors or collection issues."
            ),
        }

    def _check_allowed_values(self, df: pd.DataFrame, column: str, params: dict) -> dict | None:
        """Check values are within an allowed set."""
        allowed = params.get("values", [])
        if not allowed:
            return None

        series = df[column].dropna()
        # Cast allowed to same type as series if possible
        try:
            allowed_set = set(allowed)
        except TypeError:
            allowed_set = set(str(v) for v in allowed)

        violation_mask = ~df[column].isin(allowed_set) & df[column].notna()
        count = int(violation_mask.sum())
        if count == 0:
            return None

        total = len(df)
        affected_rows = [int(i) for i in df.index[violation_mask].tolist()[:100]]
        severity = self._severity_by_pct(count / total * 100)

        return {
            "rule_id": "INVALID_VALUE",
            "column": column,
            "rule_type": "allowed_values",
            "severity": severity,
            "count": count,
            "affected_rows": affected_rows,
            "threshold": f"allowed: {allowed[:10]}{'...' if len(allowed) > 10 else ''}",
            "params": params,
            "recommendation": (
                f"Column '{column}' has {count} value(s) not in the allowed set. "
                "Review data entry validation or update the allowed values list."
            ),
        }

    def _check_regex(self, df: pd.DataFrame, column: str, params: dict) -> dict | None:
        """Check values match a regex pattern."""
        pattern = params.get("pattern")
        if not pattern:
            return None

        try:
            compiled = re.compile(pattern)
        except re.error as exc:
            return None

        str_series = df[column].astype(str)
        not_null_mask = df[column].notna()
        violation_mask = not_null_mask & ~str_series.str.match(compiled)

        count = int(violation_mask.sum())
        if count == 0:
            return None

        total = len(df)
        affected_rows = [int(i) for i in df.index[violation_mask].tolist()[:100]]
        severity = self._severity_by_pct(count / total * 100)

        return {
            "rule_id": "PATTERN_MISMATCH",
            "column": column,
            "rule_type": "regex",
            "severity": severity,
            "count": count,
            "affected_rows": affected_rows,
            "threshold": f"pattern: {pattern}",
            "params": params,
            "recommendation": (
                f"Column '{column}' has {count} value(s) that do not match the "
                f"expected pattern '{pattern}'. Review data formatting requirements."
            ),
        }

    def _check_required(self, df: pd.DataFrame, column: str, params: dict) -> dict | None:
        """Check that a column has no missing/empty values."""
        series = df[column]
        null_mask = series.isna()

        if pd.api.types.is_string_dtype(series) or series.dtype == object:
            empty_mask = series.astype(str).str.strip() == ""
            violation_mask = null_mask | (series.notna() & empty_mask)
        else:
            violation_mask = null_mask

        count = int(violation_mask.sum())
        if count == 0:
            return None

        total = len(df)
        affected_rows = [int(i) for i in df.index[violation_mask].tolist()[:100]]
        severity = self._severity_by_pct(count / total * 100)

        return {
            "rule_id": "REQUIRED_FIELD_EMPTY",
            "column": column,
            "rule_type": "required",
            "severity": severity,
            "count": count,
            "affected_rows": affected_rows,
            "threshold": "not null/empty",
            "params": params,
            "recommendation": (
                f"Column '{column}' is marked required but has {count} missing/empty value(s). "
                "Enforce non-null constraint or investigate upstream data gaps."
            ),
        }

    def _check_type(self, df: pd.DataFrame, column: str, params: dict) -> dict | None:
        """Check values can be cast to the expected type."""
        expected_type = params.get("expected_type", "")
        if not expected_type:
            return None

        series = df[column].dropna()
        total = len(df)

        if expected_type in ("int", "integer"):
            numeric = pd.to_numeric(series, errors="coerce")
            violation_mask_full = df[column].notna() & pd.to_numeric(df[column], errors="coerce").isna()
            violation_mask_full |= df[column].notna() & (
                pd.to_numeric(df[column], errors="coerce") % 1 != 0
            )
        elif expected_type in ("float", "number", "numeric"):
            violation_mask_full = df[column].notna() & pd.to_numeric(df[column], errors="coerce").isna()
        elif expected_type in ("datetime", "date"):
            parsed = pd.to_datetime(df[column], errors="coerce")
            violation_mask_full = df[column].notna() & parsed.isna()
        elif expected_type in ("bool", "boolean"):
            bool_values = {True, False, 1, 0, "true", "false", "True", "False", "1", "0", "yes", "no"}
            violation_mask_full = df[column].notna() & ~df[column].isin(bool_values)
        else:
            return None

        count = int(violation_mask_full.sum())
        if count == 0:
            return None

        affected_rows = [int(i) for i in df.index[violation_mask_full].tolist()[:100]]
        severity = self._severity_by_pct(count / total * 100)

        return {
            "rule_id": "TYPE_MISMATCH",
            "column": column,
            "rule_type": "type",
            "severity": severity,
            "count": count,
            "affected_rows": affected_rows,
            "threshold": f"expected type: {expected_type}",
            "params": params,
            "recommendation": (
                f"Column '{column}' has {count} value(s) that cannot be cast to '{expected_type}'. "
                "Check data types and clean or coerce values."
            ),
        }

    # ------------------------------------------------------------------ #
    # Helpers                                                              #
    # ------------------------------------------------------------------ #

    @staticmethod
    def _range_desc(min_val: Any, max_val: Any) -> str:
        if min_val is not None and max_val is not None:
            return f"[{min_val}, {max_val}]"
        if min_val is not None:
            return f">= {min_val}"
        if max_val is not None:
            return f"<= {max_val}"
        return "unbounded"

    @staticmethod
    def _severity_by_pct(pct: float) -> str:
        if pct >= 20:
            return "high"
        if pct >= 5:
            return "medium"
        return "low"
