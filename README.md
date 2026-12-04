# DataGuard – Automated Dataset Quality Inspection & Reliability

## Product Overview

**DataGuard** is an end-to-end automated dataset quality inspection, profiling, cleaning, and reliability scoring platform. Teams upload raw tabular datasets (`CSV`, `JSON`, `Excel`), and DataGuard automatically inspects them for missing values, duplicate rows, statistical outliers, range/schema violations, and categorical inconsistencies—producing an overall **Quality Score (0–100)**, interactive visual diagnostics, automated/configurable cleaning pipelines, and downloadable **PDF, Excel, and CSV** quality reports.

---

## Problem Statement

Modern analytics and machine-learning pipelines frequently fail or produce misleading results due to poor input data quality—silent missing values, duplicate records, extreme outliers, inconsistent category casing/spelling, and out-of-range values. Manual inspection with ad-hoc scripts is slow, error-prone, and non-reproducible across teams.

**DataGuard** solves this by providing a centralized, automated, and auditable workflow to:
1. Profile datasets immediately upon upload (schema, types, distributions, summary statistics).
2. Detect and quantify data quality issues using configurable statistical and rule-based engines.
3. Score dataset reliability objectively and track quality improvements across cleaned dataset versions.
4. Clean datasets safely and export standardized, shareable quality reports.

---

## Technical Stack

| Layer | Technologies Used |
|-------|-------------------|
| **Frontend** | React 18 (`^18.3.1`), TypeScript (`^5.4.5`), Vite 5 (`^5.3.1`), Tailwind CSS (`^3.4.4`) |
| **Frontend State & Forms** | TanStack React Query (`^5.40.0`), React Router DOM (`^6.23.1`), React Hook Form (`^7.52.0`), Zod (`^3.23.8`), Axios (`^1.7.2`) |
| **Frontend Charts & Icons** | Recharts (`^2.12.7`), Lucide React (`^0.396.0`) |
| **Backend API** | Python 3.11+, FastAPI (`0.111.0`), Uvicorn (`0.29.0`), Pydantic (`2.7.1`), Pydantic Settings (`2.3.0`) |
| **Database** | MongoDB / MongoDB Atlas (`pymongo 4.7.2`, `motor 3.4.0` async driver) |
| **Authentication & Security** | JWT (`python-jose[cryptography] 3.3.0`), `passlib[bcrypt] 1.7.4` |
| **Data Analytics & ML** | Pandas (`2.2.2`), NumPy (`1.26.4`), SciPy (`1.13.0`), Statsmodels (`0.14.2`), Scikit-learn (`1.5.0`) |
| **Report & File Processing** | ReportLab (`4.2.2` PDF), OpenPyXL (`3.1.3`), XlsxWriter (`3.2.0`), aiofiles (`23.2.1`) |
| **Testing** | Pytest (`8.2.2`), Pytest-Asyncio (`0.23.7`), HTTPX (`0.27.0`) |

---

## System Modules

### Backend Modules (`backend/app/`)
- **`api/v1/`**: Versioned REST API routers for authentication, datasets, analysis, cleaning, reports, and admin endpoints.
- **`core/`**: Application configuration (`config.py`), MongoDB connection lifecycle, and JWT/bcrypt security utilities (`security.py`).
- **`analytics/`**: Core data-inspection engines:
  - `profiler.py` – Column type inference & statistical profiling
  - `missing_values.py` – Null/empty cell detection & quantification
  - `duplicates.py` – Exact and near-duplicate row detection
  - `outlier_engine.py` – IQR / Z-score / statistical outlier detection
  - `range_validator.py` – Min/max and rule-based range validation
  - `category_checker.py` – Whitespace, casing, and category inconsistency checks
  - `quality_scorer.py` – Weighted 0–100 dataset reliability scoring
  - `cleaning.py` – Automated data cleaning & versioned transformation engine
  - `report_generator.py` – PDF, Excel, and CSV report builder
  - `engine.py` – Orchestrates end-to-end inspection runs
- **`services/`**: Business logic layer (`auth_service.py`, `dataset_service.py`, `analysis_service.py`, `cleaning_service.py`, `report_service.py`).
- **`repositories/`**: MongoDB data-access layer (`base.py`, `user_repo.py`, `dataset_repo.py`, `analysis_repo.py`).
- **`models/` & `schemas/`**: MongoDB collection constants (`collections.py`) and Pydantic request/response schemas.
- **`workers/`**: Background processing tasks for dataset analysis and cleaning jobs.

### Frontend Modules (`frontend/src/features/`)
- **`auth`**: Login, registration, and protected route session handling.
- **`overview`**: Executive quality dashboard and KPI summary views.
- **`datasets`**: Dataset upload, listing, version history, and schema preview.
- **`processing`**: Live job status and inspection pipeline progress tracking.
- **`profiling`**: Column-level distributions, summary stats, and type breakdowns.
- **`quality`**: Quality score breakdown, validation rules, and issue explorer.
- **`outliers`**: Interactive outlier visualizations and anomaly inspection.
- **`cleaning`**: Data-cleaning configuration, preview, and execution.
- **`reports`**: Downloadable PDF, Excel, and CSV quality reports.
- **`admin`**: User management, system configuration, and audit logs.

---

## Environment Variables (`.env`)

### 1. Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and configure:

```env
MONGODB_URI=mongodb://localhost:27017
MONGODB_DATABASE=dataguard
JWT_SECRET_KEY=your-very-long-random-secret-key-here
ACCESS_TOKEN_EXPIRE_MINUTES=60
CORS_ORIGINS=["http://localhost:5173"]
STORAGE_ROOT=./storage
MAX_UPLOAD_MB=50
MAX_ROWS=500000
MAX_COLUMNS=500
LOG_LEVEL=INFO
```

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB local or MongoDB Atlas connection string |
| `MONGODB_DATABASE` | Target MongoDB database name (e.g., `dataguard` or `DataGuard`) |
| `JWT_SECRET_KEY` | Secret key used to sign JWT access tokens |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT token expiration time in minutes |
| `CORS_ORIGINS` | Allowed frontend origin(s) as a JSON array |
| `STORAGE_ROOT` | Local folder for uploaded datasets and generated reports |
| `MAX_UPLOAD_MB` | Maximum upload file size in MB |
| `MAX_ROWS` / `MAX_COLUMNS` | Maximum dataset row and column limits |
| `LOG_LEVEL` | Logging verbosity (`INFO`, `DEBUG`, `WARNING`) |

### 2. Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env` and set:

```env
VITE_API_URL=http://localhost:8000/api
```

---

## Installation & How to Run

### Prerequisites
- **Node.js**: 20 LTS or higher
- **Python**: 3.11 or higher
- **MongoDB**: Local MongoDB or MongoDB Atlas cluster

### 1. Backend Setup & Run (FastAPI)

```powershell
# 1. Navigate to the backend folder
cd backend

# 2. Create virtual environment (skip if backend/venv already exists)
python -m venv venv

# 3. Activate the virtual environment
# PowerShell:
.\venv\Scripts\Activate.ps1
# Command Prompt (cmd):
.\venv\Scripts\activate.bat

# 4. Install Python dependencies
pip install -r requirements.txt

# 5. (Optional) Seed default admin users
python seed_users.py

# 6. Start the FastAPI server
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

> [!TIP]
> **Windows Application Control Note:** If `pip.exe` or `uvicorn.exe` is blocked by an Application Control policy, invoke them via `python.exe -m` instead:
> ```powershell
> .\venv\Scripts\python.exe -m pip install -r requirements.txt
> .\venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
> ```

- **Backend API:** `http://127.0.0.1:8000`
- **Swagger UI:** `http://127.0.0.1:8000/docs`
- **ReDoc:** `http://127.0.0.1:8000/redoc`

### 2. Frontend Setup & Run (React + Vite)

Open a new terminal window:

```powershell
# 1. Navigate to the frontend folder
cd frontend

# 2. Install Node.js dependencies
npm install

# 3. Start the Vite development server
npm run dev
```

- **Frontend App:** `http://localhost:5173`

---

## Clear Data & Database Reset Script

To clear uploaded datasets, analysis results, quality issues, cleaning jobs, generated reports, audit logs, and local storage files (configured via `backend/.env`), use `backend/clear_data.py`:

```powershell
cd backend

# Preview what will be deleted without making changes
.\venv\Scripts\python.exe clear_data.py --dry-run

# Clear dataset, analysis, report, and storage data (preserves users/roles/workspaces)
.\venv\Scripts\python.exe clear_data.py

# Clear everything including users, roles, and workspaces (skip prompt with --yes)
.\venv\Scripts\python.exe clear_data.py --include-users --yes
```

*(To re-create default user accounts after clearing users, run `.\venv\Scripts\python.exe seed_users.py`.)*

---

## Project Structure

```
DataGuard – Automated Dataset Quality Inspection & Reliability/
├── backend/
│   ├── app/
│   │   ├── analytics/          # Profiling, missing, duplicates, outliers, scoring, cleaning, reports
│   │   ├── api/v1/             # FastAPI route handlers
│   │   ├── core/               # Settings (.env), DB connection, JWT security
│   │   ├── models/             # MongoDB collection constants
│   │   ├── repositories/       # Database CRUD repositories
│   │   ├── schemas/            # Pydantic request/response schemas
│   │   ├── services/           # Business logic services
│   │   ├── tests/              # Unit and integration tests
│   │   ├── utils/              # Shared helper utilities
│   │   ├── workers/            # Background job workers
│   │   └── main.py             # FastAPI entrypoint
│   ├── clear_data.py           # Safe data & storage clearing script
│   ├── reset_db_tool.py        # Full DB purge & default admin re-seed utility
│   ├── seed_users.py           # Seed default users
│   ├── requirements.txt        # Python dependencies
│   ├── .env.example            # Backend env template
│   └── .env                    # Backend env config
├── frontend/
│   ├── src/
│   │   ├── app/                # Root App & routing
│   │   ├── components/         # Shared UI components
│   │   ├── context/            # React context providers
│   │   ├── features/           # Feature modules (auth, datasets, profiling, quality, cleaning, etc.)
│   │   ├── hooks/              # Custom React hooks
│   │   ├── schemas/            # Zod validation schemas
│   │   ├── services/           # Axios API client services
│   │   ├── styles/             # Global & Tailwind styles
│   │   ├── types/              # TypeScript interfaces
│   │   └── main.tsx            # Frontend entrypoint
│   ├── package.json            # Frontend dependencies & scripts
│   ├── .env.example            # Frontend env template
│   └── .env                    # Frontend env config
├── fixtures/                   # Sample CSV & expected test fixtures
└── README.md                   # Project documentation
```

---

## License

MIT License
