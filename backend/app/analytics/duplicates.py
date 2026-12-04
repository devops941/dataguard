"""
DataGuard – Duplicate Detector
Finds full-row duplicates and key-column duplicates.
"""

from __future__ import annotations

import pandas as pd


class DuplicateDetector:
    """Detect duplicate rows in a DataFrame (full or key-column scoped)."""

    # ------------------------------------------------------------------ #
    # Public API                                                           #
    # ------------------------------------------------------------------ #

    def detect(self, df: pd.DataFrame, key_columns: list | None = None) -> dict:
        """
        Detect duplicate rows.

        Parameters
        ----------
        df : pd.DataFrame
        key_columns : list[str] | None
            If provided, duplication is judged on these columns only.

        Returns
        -------
        dict with keys:
            total_duplicate_rows, duplicate_pct, duplicate_groups, findings
        """
        if df.empty:
            return self._empty_result()

        # Validate key columns
        effective_keys: list[str] | None = None
        if key_columns:
            effective_keys = [c for c in key_columns if c in df.columns]
            if not effective_keys:
                effective_keys = None  # fall back to full-row

        total_rows = len(df)
        scope_label = "full-row" if effective_keys is None else f"key-columns ({', '.join(effective_keys)})"

        # Duplicate mask: True for rows that are duplicates of a previous row
        if effective_keys:
            dup_mask = df.duplicated(subset=effective_keys, keep="first")
        else:
            dup_mask = df.duplicated(keep="first")

        total_duplicate_rows = int(dup_mask.sum())
        duplicate_pct = round(total_duplicate_rows / total_rows * 100, 4) if total_rows else 0.0

        duplicate_groups = self._build_groups(df, dup_mask, effective_keys)

        findings = self._build_findings(
            total_duplicate_rows, duplicate_pct, duplicate_groups, scope_label, effective_keys
        )

        return {
            "total_duplicate_rows": total_duplicate_rows,
            "duplicate_pct": duplicate_pct,
            "duplicate_groups": duplicate_groups,
            "findings": findings,
        }

    # ------------------------------------------------------------------ #
    # Group building                                                       #
    # ------------------------------------------------------------------ #

    def _build_groups(
        self,
        df: pd.DataFrame,
        dup_mask: pd.Series,
        key_columns: list[str] | None,
    ) -> list[dict]:
        """Group duplicates by their canonical (first occurrence) row."""
        if dup_mask.sum() == 0:
            return []

        groups: list[dict] = []

        # Build a grouping key
        if key_columns:
            subset_df = df[key_columns]
        else:
            subset_df = df

        # Map each row's hash/group key to its first representative
        # We use groupby on the actual values for correctness
        try:
            grouped = subset_df.groupby(list(subset_df.columns), sort=False, dropna=False)
        except Exception:
            # Fallback for unhashable types
            return self._fallback_groups(df, dup_mask)

        group_id = 0
        for _, group_idx in grouped.groups.items():
            if len(group_idx) < 2:
                continue
            representative = int(group_idx[0])
            duplicate_indices = [int(i) for i in group_idx[1:]]
            groups.append(
                {
                    "group_id": group_id,
                    "representative_row": representative,
                    "duplicate_row_indices": duplicate_indices,
                    "count": len(group_idx),
                }
            )
            group_id += 1

        return groups

    def _fallback_groups(self, df: pd.DataFrame, dup_mask: pd.Series) -> list[dict]:
        """Simple fallback when groupby fails (e.g., mixed/unhashable types)."""
        dup_indices = [int(i) for i in df.index[dup_mask].tolist()]
        if not dup_indices:
            return []
        return [
            {
                "group_id": 0,
                "representative_row": -1,  # unknown representative
                "duplicate_row_indices": dup_indices[:100],
                "count": len(dup_indices),
            }
        ]

    # ------------------------------------------------------------------ #
    # Findings                                                             #
    # ------------------------------------------------------------------ #

    def _build_findings(
        self,
        total_duplicate_rows: int,
        duplicate_pct: float,
        duplicate_groups: list[dict],
        scope_label: str,
        key_columns: list[str] | None,
    ) -> list[dict]:
        if total_duplicate_rows == 0:
            return []

        severity = "high" if duplicate_pct >= 20 else ("medium" if duplicate_pct >= 5 else "low")

        affected_rows: list[int] = []
        for grp in duplicate_groups[:50]:  # cap for payload size
            affected_rows.extend(grp["duplicate_row_indices"][:10])

        if key_columns:
            rec = (
                f"{total_duplicate_rows} duplicate rows detected based on key columns "
                f"[{', '.join(key_columns)}] ({duplicate_pct:.2f}% of total). "
                "Remove duplicates or investigate why the same keys appear multiple times."
            )
            rule_id = "DUPLICATE_KEY"
        else:
            rec = (
                f"{total_duplicate_rows} exact duplicate rows detected ({duplicate_pct:.2f}% of total). "
                "Consider using df.drop_duplicates() to remove them before analysis."
            )
            rule_id = "DUPLICATE_ROW"

        return [
            {
                "rule_id": rule_id,
                "column": ", ".join(key_columns) if key_columns else "ALL",
                "severity": severity,
                "count": total_duplicate_rows,
                "duplicate_groups": len(duplicate_groups),
                "scope": scope_label,
                "affected_rows": affected_rows[:100],
                "recommendation": rec,
            }
        ]

    # ------------------------------------------------------------------ #
    # Helpers                                                              #
    # ------------------------------------------------------------------ #

    @staticmethod
    def _empty_result() -> dict:
        return {
            "total_duplicate_rows": 0,
            "duplicate_pct": 0.0,
            "duplicate_groups": [],
            "findings": [],
        }
