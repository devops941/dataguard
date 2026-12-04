"""
DataGuard – Dataset Profiler
Produces a comprehensive statistical profile of a pandas DataFrame.
"""

from __future__ import annotations

import math
from typing import Any

import numpy as np
import pandas as pd


class DatasetProfiler:
    """Generate a full statistical profile for a DataFrame."""

    # ------------------------------------------------------------------ #
    # Public API                                                           #
    # ------------------------------------------------------------------ #

    def profile(self, df: pd.DataFrame) -> dict:
        """Return a complete profile dict for *df*."""
        if df.empty:
            return self._empty_profile()

        schema = self._build_schema(df)
        column_profiles: dict[str, dict] = {}

        for col in df.columns:
            series = df[col]
            inferred = self._infer_type(series)
            col_profile = self._base_profile(series, inferred)

            if inferred == "numeric":
                col_profile.update(self._numeric_stats(series))
            elif inferred == "string":
                col_profile.update(self._string_stats(series))
            # datetime columns – base profile is sufficient

            column_profiles[col] = col_profile

        summary = self._build_summary(df, column_profiles)

        return {
            "schema": schema,
            "column_profiles": column_profiles,
            "summary": summary,
        }

    # ------------------------------------------------------------------ #
    # Schema                                                               #
    # ------------------------------------------------------------------ #

    def _build_schema(self, df: pd.DataFrame) -> dict:
        columns = []
        for col in df.columns:
            series = df[col]
            columns.append(
                {
                    "name": col,
                    "dtype": str(series.dtype),
                    "inferred_type": self._infer_type(series),
                    "nullable": bool(series.isna().any()),
                }
            )
        return {
            "row_count": len(df),
            "column_count": len(df.columns),
            "columns": columns,
        }

    # ------------------------------------------------------------------ #
    # Type inference                                                       #
    # ------------------------------------------------------------------ #

    def _infer_type(self, series: pd.Series) -> str:
        if pd.api.types.is_datetime64_any_dtype(series):
            return "datetime"
        if pd.api.types.is_bool_dtype(series):
            return "boolean"
        if pd.api.types.is_numeric_dtype(series):
            return "numeric"
        # Try to coerce to datetime
        if series.dtype == object:
            non_null = series.dropna().astype(str)
            if len(non_null) > 0:
                try:
                    parsed = pd.to_datetime(non_null.iloc[: min(50, len(non_null))], infer_datetime_format=True, errors="coerce")
                    if parsed.notna().mean() > 0.8:
                        return "datetime"
                except Exception:
                    pass
            return "string"
        return "string"

    # ------------------------------------------------------------------ #
    # Base profile (all column types)                                      #
    # ------------------------------------------------------------------ #

    def _base_profile(self, series: pd.Series, inferred_type: str) -> dict:
        total = len(series)
        null_count = int(series.isna().sum())
        non_null = series.dropna()
        unique_count = int(non_null.nunique())

        # Top-10 values
        top_values = []
        if len(non_null) > 0:
            vc = non_null.value_counts(dropna=True).head(10)
            for val, cnt in vc.items():
                top_values.append(
                    {
                        "value": self._json_safe(val),
                        "count": int(cnt),
                        "pct": round(float(cnt) / total * 100, 4) if total else 0.0,
                    }
                )

        return {
            "dtype": str(series.dtype),
            "inferred_type": inferred_type,
            "null_count": null_count,
            "null_pct": round(null_count / total * 100, 4) if total else 0.0,
            "unique_count": unique_count,
            "unique_pct": round(unique_count / total * 100, 4) if total else 0.0,
            "top_values": top_values,
        }

    # ------------------------------------------------------------------ #
    # Numeric stats                                                        #
    # ------------------------------------------------------------------ #

    def _numeric_stats(self, series: pd.Series) -> dict:
        clean = pd.to_numeric(series, errors="coerce").replace([np.inf, -np.inf], np.nan).dropna()

        if len(clean) == 0:
            return {
                "mean": None, "std": None, "min": None, "max": None,
                "q1": None, "median": None, "q3": None,
                "skewness": None, "kurtosis": None,
                "histogram": [],
            }

        q1 = float(clean.quantile(0.25))
        q3 = float(clean.quantile(0.75))

        skewness: float | None = None
        kurtosis_val: float | None = None
        if len(clean) >= 3:
            try:
                skewness = float(clean.skew())
            except Exception:
                pass
            try:
                kurtosis_val = float(clean.kurtosis())
            except Exception:
                pass

        histogram = self._build_histogram(clean, bins=20)

        return {
            "mean": round(float(clean.mean()), 6),
            "std": round(float(clean.std()), 6) if len(clean) > 1 else 0.0,
            "min": float(clean.min()),
            "max": float(clean.max()),
            "q1": round(q1, 6),
            "median": round(float(clean.median()), 6),
            "q3": round(q3, 6),
            "skewness": round(skewness, 6) if skewness is not None and not math.isnan(skewness) else None,
            "kurtosis": round(kurtosis_val, 6) if kurtosis_val is not None and not math.isnan(kurtosis_val) else None,
            "histogram": histogram,
        }

    def _build_histogram(self, series: pd.Series, bins: int = 20) -> list[dict]:
        if len(series) == 0:
            return []
        min_val = float(series.min())
        max_val = float(series.max())
        if min_val == max_val:
            return [{"bin_start": min_val, "bin_end": max_val, "count": int(len(series))}]
        try:
            counts, edges = np.histogram(series, bins=bins)
            return [
                {
                    "bin_start": round(float(edges[i]), 6),
                    "bin_end": round(float(edges[i + 1]), 6),
                    "count": int(counts[i]),
                }
                for i in range(len(counts))
            ]
        except Exception:
            return []

    # ------------------------------------------------------------------ #
    # String stats                                                         #
    # ------------------------------------------------------------------ #

    def _string_stats(self, series: pd.Series) -> dict:
        str_series = series.dropna().astype(str)
        if len(str_series) == 0:
            return {
                "avg_length": 0.0,
                "min_length": 0,
                "max_length": 0,
                "blank_count": 0,
                "whitespace_only_count": 0,
            }

        lengths = str_series.str.len()
        blank_count = int((str_series == "").sum())
        whitespace_only_count = int((str_series.str.strip() == "").sum()) - blank_count

        return {
            "avg_length": round(float(lengths.mean()), 4),
            "min_length": int(lengths.min()),
            "max_length": int(lengths.max()),
            "blank_count": blank_count,
            "whitespace_only_count": max(0, whitespace_only_count),
        }

    # ------------------------------------------------------------------ #
    # Summary                                                              #
    # ------------------------------------------------------------------ #

    def _build_summary(self, df: pd.DataFrame, column_profiles: dict) -> dict:
        numeric_cols = sum(1 for p in column_profiles.values() if p["inferred_type"] == "numeric")
        categorical_cols = sum(1 for p in column_profiles.values() if p["inferred_type"] == "string")
        datetime_cols = sum(1 for p in column_profiles.values() if p["inferred_type"] == "datetime")

        total_cells = len(df) * len(df.columns) if len(df.columns) > 0 else 1
        total_missing = sum(p["null_count"] for p in column_profiles.values())
        total_missing_pct = round(total_missing / total_cells * 100, 4) if total_cells > 0 else 0.0

        return {
            "numeric_columns": numeric_cols,
            "categorical_columns": categorical_cols,
            "datetime_columns": datetime_cols,
            "total_missing_pct": total_missing_pct,
        }

    # ------------------------------------------------------------------ #
    # Helpers                                                              #
    # ------------------------------------------------------------------ #

    def _empty_profile(self) -> dict:
        return {
            "schema": {"row_count": 0, "column_count": 0, "columns": []},
            "column_profiles": {},
            "summary": {
                "numeric_columns": 0,
                "categorical_columns": 0,
                "datetime_columns": 0,
                "total_missing_pct": 0.0,
            },
        }

    def _json_safe(self, val: Any) -> Any:
        """Convert a value to a JSON-serialisable type."""
        if val is None or (isinstance(val, float) and math.isnan(val)):
            return None
        if isinstance(val, (np.integer,)):
            return int(val)
        if isinstance(val, (np.floating,)):
            return float(val)
        if isinstance(val, (np.bool_,)):
            return bool(val)
        return val
