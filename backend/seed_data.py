r"""
DataGuard - Data Upload & Seeding Utility Script

Seeds default admin users (if missing), uploads sample datasets (or a custom
local file via --file), and runs Profiling, Quality Checks, and Outlier Analysis
so the dashboard is populated immediately.

Usage:
    .\venv\Scripts\python.exe seed_data.py
    .\venv\Scripts\python.exe seed_data.py --email user_gokul@dataguard.io
    .\venv\Scripts\python.exe seed_data.py --file ..\path\to\my_data.csv --name "Sales Data"
    .\venv\Scripts\python.exe seed_data.py --skip-analysis
"""

import argparse
import asyncio
import io
import sys
from pathlib import Path
from typing import List, Optional, Tuple

from fastapi import UploadFile

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import close_db, connect_db, get_database  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.repositories.user_repo import UserRepository  # noqa: E402
from app.services.analysis_service import AnalysisService  # noqa: E402
from app.services.dataset_service import DatasetService  # noqa: E402

DEFAULT_USERS: List[Tuple[str, str, str, str]] = [
    ("admin@dataguard.io", "dataguard123", "DataGuard Admin", "admin"),
    ("admin@buyerdna.com", "dataguard123", "BuyerDNA Admin", "admin"),
    ("user_gokul@dataguard.io", "dataguard123", "Gokul", "admin"),
]

SAMPLE_DATASETS: List[dict] = [
    {
        "filename": "customer_transactions_sample.csv",
        "name": "Customer Transactions (Sample)",
        "description": "Sample retail dataset with missing values, duplicate rows, outliers, and category casing issues.",
        "tags": ["sample", "retail", "transactions"],
        "csv": (
            "customer_id,full_name,age,country,purchase_amount,signup_date,segment\n"
            "1001,Alice Johnson,29,USA,149.50,2026-01-10,Gold\n"
            "1002,Bob Smith,,usa,89.00,2026-01-12,silver\n"
            "1003,Charlie Lee,42,India,230.75,2026-01-15,GOLD\n"
            "1004,Diana Prince,35,UK,199.99,2026-01-18,Bronze\n"
            "1004,Diana Prince,35,UK,199.99,2026-01-18,Bronze\n"
            "1005,Evan Wright,27, India ,54.20,2026-01-20,Silver\n"
            "1006,Fiona Chen,31,Canada,9999.99,2026-01-22,Gold\n"
            "1007,George King,,USA,,2026-01-25,bronze\n"
            "1008,Hannah Patel,38,India,310.00,2026-01-28,Gold\n"
            "1009,Ian Brooks,45,UK,120.40,2026-02-01,Silver\n"
            "1010,Julia Gomez,24,USA,75.00,2026-02-03,Bronze\n"
            "1011,Kevin Park,52,Canada,410.25,2026-02-05,Gold\n"
            "1012,Laura Silva,29,Brazil,160.00,2026-02-07,Silver\n"
            "1013,Mike Ross,33,USA,142.80,2026-02-09,Gold\n"
            "1014,Nina Verma,40,India,275.60,2026-02-11,Gold\n"
        ),
    },
    {
        "filename": "employee_hr_sample.csv",
        "name": "Employee HR Records (Sample)",
        "description": "Sample HR dataset with salary outliers, missing departments, and duplicate entries.",
        "tags": ["sample", "hr", "employees"],
        "csv": (
            "emp_id,name,department,salary,experience_years,status\n"
            "E01,Arjun Mehta,Engineering,85000,5,Active\n"
            "E02,Priya Nair,Engineering,92000,6,active\n"
            "E03,Rahul Verma,Marketing,64000,3,Active\n"
            "E04,Sneha Iyer,,58000,2,Active\n"
            "E05,Vikram Rao,Sales,71000,4,Inactive\n"
            "E05,Vikram Rao,Sales,71000,4,Inactive\n"
            "E06,Ananya Das,Engineering,450000,7,Active\n"
            "E07,Karan Malhotra,HR,52000,,Active\n"
            "E08,Meera Krishnan,Marketing,67500,4,ACTIVE\n"
            "E09,Rohan Kapoor,Sales,73000,5,Active\n"
            "E10,Divya Menon,Engineering,88000,5,Active\n"
            "E11,Sanjay Gupta,HR,55000,3,Active\n"
        ),
    },
]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Seed default users and upload/analyze datasets in DataGuard."
    )
    parser.add_argument(
        "--email",
        default="admin@dataguard.io",
        help="Owner email for seeded datasets (default: admin@dataguard.io).",
    )
    parser.add_argument(
        "--file",
        dest="file_path",
        default=None,
        help="Optional path to a local CSV/XLSX/JSON/Parquet file to upload instead of built-in samples.",
    )
    parser.add_argument(
        "--name",
        default=None,
        help="Optional display name when uploading a custom --file.",
    )
    parser.add_argument(
        "--skip-analysis",
        action="store_true",
        help="Upload datasets only without running profiling, quality checks, or outlier analysis.",
    )
    return parser.parse_args()


async def ensure_users(db) -> dict:
    """Seed default users if missing and return a map of email -> user_id."""
    repo = UserRepository(db)
    user_ids = {}
    for email, password, full_name, role in DEFAULT_USERS:
        existing = await repo.find_by_email(email)
        if existing:
            uid = str(existing.get("id") or existing.get("_id"))
            user_ids[email] = uid
            print(f"  • User already exists: {email}")
        else:
            uid = await repo.create_user(
                email=email,
                hashed_password=hash_password(password),
                full_name=full_name,
                role=role,
            )
            user_ids[email] = uid
            print(f"  ✓ Created user: {email} (Password: {password}, Role: {role})")
    return user_ids


async def upload_and_analyze(
    db,
    user_id: str,
    filename: str,
    raw_bytes: bytes,
    name: Optional[str],
    description: Optional[str],
    tags: Optional[List[str]],
    skip_analysis: bool,
) -> None:
    upload = UploadFile(file=io.BytesIO(raw_bytes), filename=filename)
    dataset = await DatasetService.upload_dataset(
        file=upload,
        workspace_id=user_id,
        user_id=user_id,
        db=db,
        name=name,
        description=description,
        tags=tags,
    )
    print(f"  ✓ Uploaded dataset '{dataset.name}' (id={dataset.id}, rows={dataset.row_count}, cols={dataset.column_count})")

    if skip_analysis:
        return

    prof_job = await AnalysisService.start_profiling(dataset.id, user_id, db)
    print(f"    • Profiling job: {prof_job.status} (id={prof_job.id})")

    qual_job = await AnalysisService.run_quality_checks(dataset.id, user_id, db)
    print(f"    • Quality check job: {qual_job.status} (id={qual_job.id})")

    out_job = await AnalysisService.run_outlier_analysis(dataset.id, user_id, db)
    print(f"    • Outlier analysis job: {out_job.status} (id={out_job.id})")


async def main_async(args: argparse.Namespace) -> int:
    print("=" * 60)
    print("  DataGuard - Data Upload & Seeding Utility")
    print("=" * 60)

    await connect_db()
    db = get_database()
    try:
        print("\n[1/2] Ensuring default users...")
        user_ids = await ensure_users(db)

        owner_id = user_ids.get(args.email)
        if not owner_id:
            repo = UserRepository(db)
            target = await repo.find_by_email(args.email)
            if not target:
                print(f"ERROR: Target user '{args.email}' not found.")
                return 1
            owner_id = str(target.get("id") or target.get("_id"))

        print(f"\n[2/2] Uploading datasets for '{args.email}' (workspace={owner_id})...")
        if args.file_path:
            src = Path(args.file_path).resolve()
            if not src.exists() or not src.is_file():
                print(f"ERROR: File not found: {src}")
                return 1
            await upload_and_analyze(
                db=db,
                user_id=owner_id,
                filename=src.name,
                raw_bytes=src.read_bytes(),
                name=args.name or src.stem,
                description=f"Uploaded via seed_data.py from {src.name}",
                tags=["uploaded", "seed"],
                skip_analysis=args.skip_analysis,
            )
        else:
            for sample in SAMPLE_DATASETS:
                await upload_and_analyze(
                    db=db,
                    user_id=owner_id,
                    filename=sample["filename"],
                    raw_bytes=sample["csv"].encode("utf-8"),
                    name=sample["name"],
                    description=sample["description"],
                    tags=sample["tags"],
                    skip_analysis=args.skip_analysis,
                )

        print("\n" + "=" * 60)
        print("DONE: Seeding & upload completed successfully!")
        print("=" * 60)
        return 0
    finally:
        await close_db()


if __name__ == "__main__":
    parsed = parse_args()
    raise SystemExit(asyncio.run(main_async(parsed)))
