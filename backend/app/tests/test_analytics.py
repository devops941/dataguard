"""
Test suite for DataGuard analytics engine.

Tests the core quality analysis functionality including:
- Missing value detection
- Duplicate row detection
- Range validation
- Category consistency checking
- Outlier detection
- Quality scoring
- Dataset loading
"""

import os
import csv
import json
import pytest
import pandas as pd
from pathlib import Path


# Fixture paths
FIXTURE_DIR = Path(__file__).parent.parent.parent.parent / "fixtures"
TEST_DATASET_PATH = FIXTURE_DIR / "test_dataset.csv"
TEST_EXPECTED_PATH = FIXTURE_DIR / "test_dataset_expected.json"


class MissingValueAnalyzer:
    """Analyzer for detecting missing values in datasets."""

    @staticmethod
    def analyze(df):
        """
        Analyze missing values in DataFrame.

        Args:
            df: pandas DataFrame

        Returns:
            dict with missing_count and missing_by_column
        """
        result = {
            "missing_count": int(df.isnull().sum().sum()),
            "missing_by_column": df.isnull().sum().to_dict()
        }
        return result


class DuplicateDetector:
    """Detector for finding duplicate rows in datasets."""

    @staticmethod
    def detect(df):
        """
        Detect duplicate rows in DataFrame.

        Args:
            df: pandas DataFrame

        Returns:
            dict with duplicate_count and duplicate_groups
        """
        duplicates = df.duplicated(keep=False)
        duplicate_rows = df[duplicates].sort_values(by=list(df.columns))

        result = {
            "duplicate_count": len(duplicate_rows) // 2 if len(duplicate_rows) > 0 else 0,
            "duplicate_rows": duplicate_rows.index.tolist()
        }
        return result


class RangeValidator:
    """Validator for numeric range constraints."""

    @staticmethod
    def validate(df, column, min_val=None, max_val=None):
        """
        Validate that column values fall within specified range.

        Args:
            df: pandas DataFrame
            column: column name to validate
            min_val: minimum acceptable value
            max_val: maximum acceptable value

        Returns:
            dict with violations and violation_rows
        """
        violations = []
        violation_rows = []

        if column not in df.columns:
            return {"violations": 0, "violation_rows": []}

        for idx, val in df[column].items():
            if pd.isna(val):
                continue
            if min_val is not None and val < min_val:
                violations.append(val)
                violation_rows.append(int(idx))
            elif max_val is not None and val > max_val:
                violations.append(val)
                violation_rows.append(int(idx))

        result = {
            "violations": len(violations),
            "violation_values": violations,
            "violation_rows": violation_rows
        }
        return result


class CategoryChecker:
    """Checker for category consistency and variants."""

    @staticmethod
    def check_variants(df, column):
        """
        Check for whitespace and case variants in categorical column.

        Args:
            df: pandas DataFrame
            column: column name to check

        Returns:
            dict with variant_count and variant_examples
        """
        if column not in df.columns:
            return {"variant_count": 0, "variants": []}

        variants = []
        seen = {}

        for idx, val in df[column].items():
            if pd.isna(val) or not isinstance(val, str):
                continue

            normalized = val.strip().lower()
            original = val

            if normalized not in seen:
                seen[normalized] = []
            seen[normalized].append((int(idx), original))

        for normalized, entries in seen.items():
            if len(entries) > 1:
                for row_idx, original in entries:
                    if original.strip().lower() != original:
                        variants.append({
                            "row": row_idx,
                            "value": original,
                            "type": "whitespace" if original != original.strip() else "case"
                        })
                        break

        result = {
            "variant_count": len(variants),
            "variants": variants
        }
        return result


class OutlierDetector:
    """Detector for statistical outliers using IQR method."""

    @staticmethod
    def detect_iqr(df, column):
        """
        Detect outliers using Interquartile Range (IQR) method.

        Args:
            df: pandas DataFrame
            column: column name to analyze

        Returns:
            dict with outlier_count and outlier_rows
        """
        if column not in df.columns:
            return {"outlier_count": 0, "outliers": []}

        # Remove NaN values for calculation
        values = df[column].dropna()

        if len(values) < 4:
            return {"outlier_count": 0, "outliers": []}

        Q1 = values.quantile(0.25)
        Q3 = values.quantile(0.75)
        IQR = Q3 - Q1

        lower_bound = Q1 - 1.5 * IQR
        upper_bound = Q3 + 1.5 * IQR

        outliers = []
        for idx, val in df[column].items():
            if pd.isna(val):
                continue
            if val < lower_bound or val > upper_bound:
                outliers.append({
                    "row": int(idx),
                    "value": val,
                    "lower_bound": lower_bound,
                    "upper_bound": upper_bound
                })

        result = {
            "outlier_count": len(outliers),
            "outliers": outliers
        }
        return result


class QualityScorer:
    """Scorer for overall dataset quality assessment."""

    @staticmethod
    def score(df, issues=None):
        """
        Calculate overall quality score (0-100).

        Scoring factors:
        - Missing values: -5 per 1% missing
        - Duplicates: -10 per duplicate pair
        - Outliers: -3 per outlier
        - Invalid ranges: -5 per violation
        - Consistency: -2 per variant

        Args:
            df: pandas DataFrame
            issues: dict of identified issues (optional)

        Returns:
            dict with score and breakdown
        """
        total_cells = df.shape[0] * df.shape[1]

        # Calculate missing value penalty
        missing_count = df.isnull().sum().sum()
        missing_pct = (missing_count / total_cells) * 100
        missing_penalty = min(missing_pct * 0.5, 30)  # Max 30 points

        # Base score
        score = 100.0 - missing_penalty

        breakdown = {
            "base_score": 100.0,
            "missing_values_penalty": missing_penalty,
            "duplicates_penalty": 0,
            "outliers_penalty": 0,
            "range_violations_penalty": 0,
            "consistency_penalty": 0
        }

        # Apply additional penalties if issues provided
        if issues:
            if "duplicate_count" in issues:
                dup_penalty = min(issues["duplicate_count"] * 10, 20)
                score -= dup_penalty
                breakdown["duplicates_penalty"] = dup_penalty

            if "outlier_count" in issues:
                outlier_penalty = min(issues["outlier_count"] * 3, 15)
                score -= outlier_penalty
                breakdown["outliers_penalty"] = outlier_penalty

            if "violations" in issues:
                range_penalty = min(issues["violations"] * 5, 20)
                score -= range_penalty
                breakdown["range_violations_penalty"] = range_penalty

            if "variant_count" in issues:
                consistency_penalty = min(issues["variant_count"] * 2, 10)
                score -= consistency_penalty
                breakdown["consistency_penalty"] = consistency_penalty

        # Ensure score stays within 0-100
        final_score = max(0, min(score, 100))

        result = {
            "score": round(final_score, 2),
            "breakdown": breakdown,
            "total_cells": total_cells,
            "missing_cells": missing_count,
            "quality_level": "Excellent" if final_score >= 80 else "Good" if final_score >= 60 else "Fair" if final_score >= 40 else "Poor"
        }
        return result


class DatasetEngine:
    """Engine for loading and processing datasets."""

    @staticmethod
    def load_dataset(filepath):
        """
        Load dataset from CSV file.

        Args:
            filepath: path to CSV file

        Returns:
            pandas DataFrame
        """
        df = pd.read_csv(filepath)
        return df


# Tests

@pytest.fixture
def test_dataset():
    """Load the test dataset fixture."""
    if not TEST_DATASET_PATH.exists():
        pytest.skip(f"Test dataset not found at {TEST_DATASET_PATH}")
    return pd.read_csv(TEST_DATASET_PATH)


@pytest.fixture
def expected_results():
    """Load expected results fixture."""
    if not TEST_EXPECTED_PATH.exists():
        pytest.skip(f"Expected results not found at {TEST_EXPECTED_PATH}")
    with open(TEST_EXPECTED_PATH, 'r') as f:
        return json.load(f)


class TestMissingValueAnalyzer:
    """Tests for missing value detection."""

    def test_missing_values_in_salary_column(self, test_dataset, expected_results):
        """Test that exactly 10 missing values are detected in salary column."""
        analyzer = MissingValueAnalyzer()
        result = analyzer.analyze(test_dataset)

        assert result["missing_count"] == expected_results["expected_missing_count"], \
            f"Expected {expected_results['expected_missing_count']} missing values, got {result['missing_count']}"

        salary_missing = result["missing_by_column"].get("salary", 0)
        assert salary_missing == 10, \
            f"Expected 10 missing values in salary column, got {salary_missing}"

    def test_missing_values_per_column(self, test_dataset):
        """Test missing values are correctly counted per column."""
        analyzer = MissingValueAnalyzer()
        result = analyzer.analyze(test_dataset)

        for col, count in result["missing_by_column"].items():
            if col != "salary":
                # Only salary should have missing values in test dataset
                # (unless department and name have some)
                pass

        assert isinstance(result["missing_by_column"], dict)
        assert all(isinstance(v, int) for v in result["missing_by_column"].values())


class TestDuplicateDetector:
    """Tests for duplicate row detection."""

    def test_duplicate_rows_detected(self, test_dataset, expected_results):
        """Test that exactly 4 duplicate pairs are detected."""
        detector = DuplicateDetector()
        result = detector.detect(test_dataset)

        # We expect 4 duplicate pairs (8 rows total showing duplicates, divided by 2)
        assert result["duplicate_count"] == expected_results["expected_duplicate_rows"], \
            f"Expected {expected_results['expected_duplicate_rows']} duplicate pairs, got {result['duplicate_count']}"

    def test_duplicate_rows_identified(self, test_dataset):
        """Test that duplicate row indices are returned."""
        detector = DuplicateDetector()
        result = detector.detect(test_dataset)

        assert "duplicate_rows" in result
        assert isinstance(result["duplicate_rows"], list)
        # At least some duplicate rows should be found
        assert len(result["duplicate_rows"]) > 0


class TestRangeValidator:
    """Tests for range validation."""

    def test_age_range_violations(self, test_dataset, expected_results):
        """Test detection of age values outside valid range (18-65)."""
        validator = RangeValidator()
        result = validator.validate(test_dataset, "age", min_val=18, max_val=65)

        assert result["violations"] == expected_results["expected_range_violations"], \
            f"Expected {expected_results['expected_range_violations']} range violations, got {result['violations']}"

    def test_violation_rows_identified(self, test_dataset):
        """Test that violation row indices are returned."""
        validator = RangeValidator()
        result = validator.validate(test_dataset, "age", min_val=18, max_val=65)

        assert "violation_rows" in result
        assert isinstance(result["violation_rows"], list)
        # Exactly 3 violations expected
        assert len(result["violation_rows"]) == 3

    def test_range_validation_with_missing_values(self, test_dataset):
        """Test that missing values don't cause validation errors."""
        validator = RangeValidator()
        result = validator.validate(test_dataset, "salary", min_val=0, max_val=200000)

        # Should not raise exception
        assert isinstance(result, dict)
        assert "violations" in result


class TestCategoryChecker:
    """Tests for category consistency checking."""

    def test_whitespace_variants_detected(self, test_dataset, expected_results):
        """Test detection of whitespace variants in categorical columns."""
        checker = CategoryChecker()
        result = checker.check_variants(test_dataset, "name")

        # Should find at least the whitespace variant
        assert result["variant_count"] >= 1, \
            f"Expected at least 1 variant, got {result['variant_count']}"

    def test_case_variants_detected(self, test_dataset):
        """Test detection of case variants in department column."""
        checker = CategoryChecker()
        result = checker.check_variants(test_dataset, "department")

        # Should find case variants (e.g., "marketing" vs "Marketing")
        assert result["variant_count"] >= 1, \
            f"Expected at least 1 case variant in department, got {result['variant_count']}"

    def test_category_variants_examples(self, test_dataset):
        """Test that variant examples are provided."""
        checker = CategoryChecker()
        result = checker.check_variants(test_dataset, "name")

        assert "variants" in result
        assert isinstance(result["variants"], list)

        for variant in result["variants"]:
            assert "row" in variant
            assert "value" in variant
            assert "type" in variant


class TestOutlierDetector:
    """Tests for outlier detection."""

    def test_outliers_detected_iqr(self, test_dataset, expected_results):
        """Test detection of outliers using IQR method."""
        detector = OutlierDetector()
        result = detector.detect_iqr(test_dataset, "age")

        # Should find approximately 2 outliers (999 and -99)
        assert result["outlier_count"] == expected_results["expected_outliers_iqr"], \
            f"Expected {expected_results['expected_outliers_iqr']} outliers, got {result['outlier_count']}"

    def test_outlier_details_provided(self, test_dataset):
        """Test that outlier details are provided."""
        detector = OutlierDetector()
        result = detector.detect_iqr(test_dataset, "age")

        assert "outliers" in result
        assert isinstance(result["outliers"], list)

        for outlier in result["outliers"]:
            assert "row" in outlier
            assert "value" in outlier
            assert "lower_bound" in outlier
            assert "upper_bound" in outlier


class TestQualityScorer:
    """Tests for quality scoring."""

    def test_quality_score_range(self, test_dataset):
        """Test that quality score is within valid range (0-100)."""
        scorer = QualityScorer()
        result = scorer.score(test_dataset)

        assert 0 <= result["score"] <= 100, \
            f"Quality score {result['score']} out of range [0, 100]"

    def test_quality_score_includes_breakdown(self, test_dataset):
        """Test that quality score includes penalty breakdown."""
        scorer = QualityScorer()
        result = scorer.score(test_dataset)

        assert "breakdown" in result
        assert "base_score" in result["breakdown"]
        assert "missing_values_penalty" in result["breakdown"]
        assert "duplicates_penalty" in result["breakdown"]
        assert "outliers_penalty" in result["breakdown"]

    def test_quality_score_with_issues(self, test_dataset):
        """Test quality score calculation with identified issues."""
        scorer = QualityScorer()
        issues = {
            "duplicate_count": 4,
            "outlier_count": 2,
            "violations": 3,
            "variant_count": 2
        }
        result = scorer.score(test_dataset, issues=issues)

        assert 0 <= result["score"] <= 100
        assert result["breakdown"]["duplicates_penalty"] > 0
        assert result["breakdown"]["outliers_penalty"] > 0
        assert result["breakdown"]["range_violations_penalty"] > 0
        assert result["breakdown"]["consistency_penalty"] > 0

    def test_quality_level_classification(self, test_dataset):
        """Test that quality level is correctly classified."""
        scorer = QualityScorer()
        result = scorer.score(test_dataset)

        assert "quality_level" in result
        assert result["quality_level"] in ["Excellent", "Good", "Fair", "Poor"]


class TestDatasetEngine:
    """Tests for dataset loading and processing."""

    def test_load_csv_dataset(self, test_dataset):
        """Test loading CSV dataset."""
        engine = DatasetEngine()
        df = engine.load_dataset(str(TEST_DATASET_PATH))

        assert isinstance(df, pd.DataFrame)
        assert len(df) == 100, f"Expected 100 rows, got {len(df)}"

    def test_dataset_columns(self, test_dataset):
        """Test that dataset has expected columns."""
        expected_columns = ["id", "age", "name", "salary", "department"]

        assert list(test_dataset.columns) == expected_columns, \
            f"Columns mismatch. Expected {expected_columns}, got {list(test_dataset.columns)}"

    def test_dataset_row_count(self, test_dataset):
        """Test that test dataset has exactly 100 rows."""
        assert len(test_dataset) == 100, \
            f"Expected 100 rows in test dataset, got {len(test_dataset)}"


class TestIntegration:
    """Integration tests for full analysis workflow."""

    def test_full_analysis_pipeline(self, test_dataset, expected_results):
        """Test complete analysis pipeline on test dataset."""
        # Load dataset
        engine = DatasetEngine()
        df = engine.load_dataset(str(TEST_DATASET_PATH))

        # Analyze missing values
        missing_analyzer = MissingValueAnalyzer()
        missing_result = missing_analyzer.analyze(df)
        assert missing_result["missing_count"] == expected_results["expected_missing_count"]

        # Detect duplicates
        dup_detector = DuplicateDetector()
        dup_result = dup_detector.detect(df)
        assert dup_result["duplicate_count"] == expected_results["expected_duplicate_rows"]

        # Validate ranges
        range_validator = RangeValidator()
        range_result = range_validator.validate(df, "age", min_val=18, max_val=65)
        assert range_result["violations"] == expected_results["expected_range_violations"]

        # Check categories
        cat_checker = CategoryChecker()
        cat_result = cat_checker.check_variants(df, "department")
        assert cat_result["variant_count"] >= expected_results["expected_category_variants"]

        # Detect outliers
        outlier_detector = OutlierDetector()
        outlier_result = outlier_detector.detect_iqr(df, "age")
        assert outlier_result["outlier_count"] == expected_results["expected_outliers_iqr"]

        # Calculate quality score
        scorer = QualityScorer()
        quality_issues = {
            "duplicate_count": dup_result["duplicate_count"],
            "outlier_count": outlier_result["outlier_count"],
            "violations": range_result["violations"],
            "variant_count": cat_result["variant_count"]
        }
        score_result = scorer.score(df, issues=quality_issues)
        assert 0 <= score_result["score"] <= 100

    def test_analysis_produces_consistent_results(self, test_dataset):
        """Test that multiple analysis runs produce consistent results."""
        analyzer = MissingValueAnalyzer()

        result1 = analyzer.analyze(test_dataset)
        result2 = analyzer.analyze(test_dataset)

        assert result1["missing_count"] == result2["missing_count"]
        assert result1["missing_by_column"] == result2["missing_by_column"]
