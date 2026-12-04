"""
DataGuard – Data Cleaner
Preview and apply cleaning operations on a DataFrame.
"""

from __future__ import annotations

from typing import Any

import pandas as pd


class DataCleaner:
    """Apply a sequence of cleaning operations to a DataFrame."""

    SUPPORTED_OPS = {
        "drop_duplicates",
        "fill_missing",
        "strip_whitespace",
        "normalize_case",
        "drop_rows",
    }

    # ------------------------------------------------------------------ #
    # Public API                                                           #
    # ------------------------------------------------------------------ #

    def preview_operations(self, df: pd.DataFrame, operations: list) -> dict:
        """
        Apply operations to a *copy* and return before/after stats plus sample rows.

        Parameters
        ----------
        df : pd.DataFrame
        operations : list[dict]
            Each op: {"op_type": str, "params": dict}

        Returns
        -------
        dict with keys: before, after, operations_applied, sample_before, sample_after
        """
        df_copy = df.copy()

        before_stats = self._stats_snapshot(df_copy)
        ops_applied: list[dict] = []
        errors: list[str] = []

        for op in operations:
            op_type = op.get("op_type")
            params = op.get("params", {})
            if op_type not in self.SUPPORTED_OPS:
                errors.append(f"Unknown op_type '{op_type}' — skipped.")
                continue
            try:
                df_copy, summary = self._apply_single(df_copy, op_type, params)
                ops_applied.append({"op_type": op_type, "params": params, "summary": summary})
            except Exception as exc:
                errors.append(f"Error in '{op_type}': {exc}")

        after_stats = self._stats_snapshot(df_copy)

        return {
            "before": before_stats,
            "after": after_stats,
            "operations_applied": ops_applied,
            "errors": errors,
            "sample_before": df.head(5).to_dict(orient="records"),
            "sample_after": df_copy.head(5).to_dict(orient="records"),
        }

    def apply_operations(self, df: pd.DataFrame, operations: list) -> pd.DataFrame:
        """
        Apply operations to the actual DataFrame in-place (returns modified copy).

        Parameters
        ----------
        df : pd.DataFrame
        operations : list[dict]

        Returns
        -------
        pd.DataFrame — cleaned copy
        """
        df_result = df.copy()
        for op in operations:
            op_type = op.get("op_type")
            params = op.get("params", {})
            if op_type not in self.SUPPORTED_OPS:
                continue
            try:
                df_result, _ = self._apply_single(df_result, op_type, params)
            except Exception:
                continue
        return df_result.reset_index(drop=True)

    # ------------------------------------------------------------------ #
    # Operation dispatcher                                                 #
    # ------------------------------------------------------------------ #

    def _apply_single(
        self, df: pd.DataFrame, op_type: str, params: dict
    ) -> tuple[pd.DataFrame, dict]:
        handler = {
            "drop_duplicates": self._op_drop_duplicates,
            "fill_missing": self._op_fill_missing,
            "strip_whitespace": self._op_strip_whitespace,
            "normalize_case": self._op_normalize_case,
            "drop_rows": self._op_drop_rows,
        }[op_type]
        return handler(df, params)

    # ------------------------------------------------------------------ #
    # Operations                                                           #
    # ------------------------------------------------------------------ #

    def _op_drop_duplicates(
        self, df: pd.DataFrame, params: dict
    ) -> tuple[pd.DataFrame, dict]:
        subset = params.get("subset")  # list of columns or None
        keep = params.get("keep", "first")
        before_len = len(df)
        df = df.drop_duplicates(subset=subset, keep=keep)
        removed = before_len - len(df)
        return df, {"rows_removed": removed}

    def _op_fill_missing(
        self, df: pd.DataFrame, params: dict
    ) -> tuple[pd.DataFrame, dict]:
        """
        Params:
            column: str | list[str] | None (None = all columns)
            strategy: 'mean' | 'median' | 'mode' | 'constant'
            value: Any (required when strategy='constant')
        """
        columns = params.get("column")
        strategy = params.get("strategy", "constant")
        fill_value = params.get("value", "")

        target_cols: list[str]
        if columns is None:
            target_cols = df.columns.tolist()
        elif isinstance(columns, str):
            target_cols = [columns]
        else:
            target_cols = list(columns)

        filled_total = 0
        for col in target_cols:
            if col not in df.columns:
                continue
            null_mask = df[col].isna()
            null_count = int(null_mask.sum())
            if null_count == 0:
                continue

            if strategy == "mean" and pd.api.types.is_numeric_dtype(df[col]):
                val = df[col].mean()
            elif strategy == "median" and pd.api.types.is_numeric_dtype(df[col]):
                val = df[col].median()
            elif strategy == "mode":
                mode_vals = df[col].mode()
                val = mode_vals.iloc[0] if len(mode_vals) > 0 else fill_value
            else:
                val = fill_value

            df[col] = df[col].fillna(val)
            filled_total += null_count

        return df, {"cells_filled": filled_total}

    def _op_strip_whitespace(
        self, df: pd.DataFrame, params: dict
    ) -> tuple[pd.DataFrame, dict]:
        """Strip leading/trailing whitespace from string columns."""
        columns = params.get("columns")
        if columns:
            target_cols = [c for c in columns if c in df.columns]
        else:
            target_cols = [c for c in df.columns if df[c].dtype == object or pd.api.types.is_string_dtype(df[c])]

        changed = 0
        for col in target_cols:
            original = df[col].copy()
            df[col] = df[col].where(df[col].isna(), df[col].astype(str).str.strip())
            changed += int((df[col] != original).sum())

        return df, {"cells_modified": changed}

    def _op_normalize_case(
        self, df: pd.DataFrame, params: dict
    ) -> tuple[pd.DataFrame, dict]:
        """
        Normalize string case.

        Params:
            columns: list[str] | None
            case: 'lower' | 'upper' | 'title' (default: 'lower')
        """
        columns = params.get("columns")
        case = params.get("case", "lower").lower()
        if columns:
            target_cols = [c for c in columns if c in df.columns]
        else:
            target_cols = [c for c in df.columns if df[c].dtype == object or pd.api.types.is_string_dtype(df[c])]

        changed = 0
        for col in target_cols:
            original = df[col].copy()
            not_null = df[col].notna()
            str_col = df.loc[not_null, col].astype(str)
            if case == "upper":
                df.loc[not_null, col] = str_col.str.upper()
            elif case == "title":
                df.loc[not_null, col] = str_col.str.title()
            else:  # lower
                df.loc[not_null, col] = str_col.str.lower()
            changed += int((df[col] != original).sum())

        return df, {"cells_modified": changed}

    def _op_drop_rows(
        self, df: pd.DataFrame, params: dict
    ) -> tuple[pd.DataFrame, dict]:
        """
        Drop specific rows or rows where a column is null/empty.

        Params:
            indices: list[int]           – explicit row indices to drop
            where_null: str | list[str]  – drop rows where these cols are null
        """
        before_len = len(df)
        indices = params.get("indices", [])
        where_null = params.get("where_null")

        drop_set: set[Any] = set()

        if indices:
            valid_indices = [i for i in indices if i in df.index]
            drop_set.update(valid_indices)

        if where_null:
            cols: list[str]
            if isinstance(where_null, str):
                cols = [where_null]
            else:
                cols = list(where_null)
            for col in cols:
                if col in df.columns:
                    null_idx = df.index[df[col].isna()].tolist()
                    drop_set.update(null_idx)

        if drop_set:
            df = df.drop(index=list(drop_set), errors="ignore")

        return df, {"rows_removed": before_len - len(df)}

    # ------------------------------------------------------------------ #
    # Stats snapshot                                                       #
    # ------------------------------------------------------------------ #

    @staticmethod
    def _stats_snapshot(df: pd.DataFrame) -> dict:
        return {
            "row_count": len(df),
            "column_count": len(df.columns),
            "null_count": int(df.isna().sum().sum()),
            "duplicate_count": int(df.duplicated().sum()),
        }
