r"""
DataGuard - Data Clearing Utility Script

Clears uploaded datasets, analysis results, quality issues, cleaning jobs,
generated reports, audit logs, and local storage files using configuration
from `backend/.env`.

Usage:
    .\venv\Scripts\python.exe clear_data.py                 # Clear dataset/analysis data (keeps users)
    .\venv\Scripts\python.exe clear_data.py --dry-run       # Preview counts without deleting
    .\venv\Scripts\python.exe clear_data.py --include-users # Also clear users, roles, and workspaces
    .\venv\Scripts\python.exe clear_data.py --yes           # Skip confirmation prompt
"""

import argparse
import os
import shutil
import sqlite3
import sys
from pathlib import Path

from pymongo import MongoClient

# Ensure `app` package is importable when invoked from any working directory
BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import settings  # noqa: E402
from app.models.collections import (  # noqa: E402
    ANALYSIS_JOBS,
    AUDIT_LOGS,
    CLEANING_JOBS,
    DATASETS,
    DATASET_VERSIONS,
    PROFILING_RESULTS,
    QUALITY_ISSUES,
    QUALITY_SCORES,
    REPORTS,
    ROLES,
    USERS,
    VALIDATION_RULES,
    WORKSPACES,
)

DATA_COLLECTIONS = [
    DATASETS,
    DATASET_VERSIONS,
    ANALYSIS_JOBS,
    PROFILING_RESULTS,
    QUALITY_ISSUES,
    VALIDATION_RULES,
    CLEANING_JOBS,
    QUALITY_SCORES,
    REPORTS,
    AUDIT_LOGS,
]

AUTH_COLLECTIONS = [
    USERS,
    ROLES,
    WORKSPACES,
]


def resolve_storage_path() -> Path:
    """Resolve STORAGE_ROOT relative to the backend directory if not absolute."""
    raw_path = Path(settings.STORAGE_ROOT)
    if raw_path.is_absolute():
        return raw_path
    return (BACKEND_DIR / raw_path).resolve()


def clear_storage(storage_dir: Path, dry_run: bool) -> int:
    """Remove all files and subdirectories inside storage_dir."""
    if not storage_dir.exists() or not storage_dir.is_dir():
        print(f"  • Storage directory not found: {storage_dir}")
        return 0

    items = list(storage_dir.iterdir())
    if not items:
        print(f"  • Storage directory already empty: {storage_dir}")
        return 0

    removed = 0
    for item in items:
        if dry_run:
            print(f"  [dry-run] Would delete: {item}")
            removed += 1
            continue

        if item.is_file() or item.is_symlink():
            item.unlink()
            removed += 1
        elif item.is_dir():
            shutil.rmtree(item)
            removed += 1

    action = "Would remove" if dry_run else "Removed"
    print(f"  ✓ {action} {removed} item(s) from {storage_dir}")
    return removed


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Clear DataGuard dataset, analysis, report, and storage data."
    )
    parser.add_argument(
        "--include-users",
        action="store_true",
        help="Also clear users, roles, and workspaces collections.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Show what would be deleted without modifying database or files.",
    )
    parser.add_argument(
        "-y",
        "--yes",
        action="store_true",
        help="Skip interactive confirmation prompt.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    target_collections = list(DATA_COLLECTIONS)
    if args.include_users:
        target_collections.extend(AUTH_COLLECTIONS)

    storage_dir = resolve_storage_path()

    print("=" * 60)
    print("  DataGuard - Clear Data Utility")
    print("=" * 60)
    print(f"Database      : {settings.MONGODB_DATABASE}")
    print(f"Storage Root  : {storage_dir}")
    print(f"Include Users : {'Yes' if args.include_users else 'No (preserved)'}")
    print(f"Mode          : {'DRY RUN' if args.dry_run else 'LIVE DELETE'}")

    if not args.dry_run and not args.yes:
        confirm = input("\nProceed with clearing this data? [y/N]: ").strip().lower()
        if confirm not in ("y", "yes"):
            print("Aborted. No data was modified.")
            return 0

    client = MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=10000)
    try:
        client.admin.command("ping")
        db = client[settings.MONGODB_DATABASE]
        existing = set(db.list_collection_names())

        print("\n[1/2] Clearing MongoDB collections...")
        total_docs = 0
        for col_name in target_collections:
            if col_name not in existing:
                print(f"  • {col_name}: (collection not present)")
                continue
            count = db[col_name].count_documents({})
            total_docs += count
            if args.dry_run:
                print(f"  [dry-run] {col_name}: {count} document(s) would be deleted")
            else:
                result = db[col_name].delete_many({})
                print(f"  ✓ {col_name}: {result.deleted_count} document(s) deleted")

        print("\n[2/3] Clearing local SQLite fallback (if present)...")
        sqlite_path = BACKEND_DIR / "dataguard.db"
        if sqlite_path.exists():
            conn = sqlite3.connect(str(sqlite_path))
            try:
                cur = conn.cursor()
                cur.execute("SELECT name FROM sqlite_master WHERE type='table'")
                tables = {row[0] for row in cur.fetchall()}
                for col_name in target_collections:
                    if col_name in tables:
                        cur.execute(f"SELECT COUNT(*) FROM \"{col_name}\"")
                        cnt = cur.fetchone()[0]
                        if args.dry_run:
                            print(f"  [dry-run] sqlite:{col_name}: {cnt} row(s) would be deleted")
                        else:
                            cur.execute(f"DELETE FROM \"{col_name}\"")
                            print(f"  ✓ sqlite:{col_name}: {cnt} row(s) deleted")
                if not args.dry_run:
                    conn.commit()
            finally:
                conn.close()
        else:
            print(f"  • SQLite fallback file not found: {sqlite_path}")

        print("\n[3/3] Clearing local storage...")
        clear_storage(storage_dir, dry_run=args.dry_run)

        print("\n" + "=" * 60)
        if args.dry_run:
            print(f"DRY RUN COMPLETE: {total_docs} document(s) would be deleted.")
        else:
            print(f"DONE: {total_docs} document(s) deleted and storage cleared.")
        print("=" * 60)
        return 0
    finally:
        client.close()


if __name__ == "__main__":
    raise SystemExit(main())
