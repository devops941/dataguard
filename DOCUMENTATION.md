# DataGuard – Automated Dataset Quality Inspection & Reliability
## Complete Technical & Academic Project Documentation

> **Document Status Legend:**
> - **`[IMPLEMENTED]`** — Verified directly in the current workspace codebase (`backend/`, `frontend/`, `README.md`).
> - **`[FRONTEND-PROTOTYPE]`** — Implemented in the React UI with local/mock state; backend persistence/API not yet wired.
> - **`[RECOMMENDED]`** — Architectural or implementation recommendation for completing or deploying the full system.
> - **`[NOT PROVIDED]`** — Academic, institutional, or external operational detail not present in the codebase.

---

## 1. Project Overview and Introduction

**DataGuard** is an automated dataset quality inspection, statistical profiling, anomaly detection, data cleaning, and reliability scoring platform `[IMPLEMENTED]`. Built with a **FastAPI** backend and a **React + TypeScript** frontend, the system enables data teams, analysts, and administrators to upload tabular datasets (`.csv`, `.xlsx`, `.xls`, `.json`, `.parquet`) and automatically evaluate their structural and statistical health.

Upon ingestion, DataGuard parses the dataset, computes column-level statistical profiles, detects missing values, duplicate rows, mixed-type columns, constant columns, and statistical outliers, and synthesizes these findings into a weighted **Quality Score (0–100)** with an **A–F** reliability grade `[IMPLEMENTED]`. Users can interactively preview and commit 11 distinct data-cleaning transformations as versioned dataset snapshots, and export standardized **PDF**, **Excel (`.xlsx`)**, and **CSV** quality reports `[IMPLEMENTED]`.

### Key Project Metadata

| Attribute | Value | Status |
|-----------|-------|--------|
| **Project Title** | DataGuard – Automated Dataset Quality Inspection & Reliability | `[IMPLEMENTED]` |
| **Application Version** | `1.0.0` (Backend `Settings.APP_VERSION`), `1.0.0` (Frontend `package.json`) | `[IMPLEMENTED]` |
| **Primary Domain** | Data Engineering, Automated Data Quality, Statistical Profiling | `[IMPLEMENTED]` |
| **Architecture Pattern** | Decoupled RESTful Client–Server SPA + Layered Service/Repository Backend | `[IMPLEMENTED]` |
| **Primary Database** | MongoDB / MongoDB Atlas (`motor` + `pymongo`) with automatic SQLite fallback (`dataguard.db`) | `[IMPLEMENTED]` |

---

## 2. Problem Statement and Objectives

### 2.1 Problem Statement
Modern analytics, business intelligence, and machine-learning pipelines depend heavily on clean, consistent, and schema-compliant tabular data. In practice, raw datasets frequently suffer from silent defects including null/empty cells, whitespace-only strings, exact or near-duplicate records, extreme numerical outliers, inconsistent categorical casing/whitespace, mixed data types within columns, and constant/zero-variance features `[IMPLEMENTED]`.

Manual inspection using ad-hoc scripts is time-consuming, non-standardized, difficult to audit, and error-prone across teams. Without an automated, repeatable quality gate prior to downstream modeling or reporting, defective data propagates silently—causing model degradation, broken dashboards, and unreliable business decisions.

### 2.2 Project Objectives
1. **Automated Multi-Format Ingestion `[IMPLEMENTED]`**: Support secure upload, checksum verification (SHA-256), size/row/column guardrails, and tabular preview for `.csv`, `.xlsx`, `.xls`, `.json`, and `.parquet` files.
2. **Comprehensive Statistical Profiling `[IMPLEMENTED]`**: Infer column types (`numeric`, `string`, `boolean`, `datetime`), compute central tendency, dispersion, quantiles, skewness, kurtosis, histograms, and top-10 frequency distributions.
3. **Multi-Dimensional Quality Inspection `[IMPLEMENTED]`**: Detect missing values, duplicate rows, constant columns, mixed-type columns, range/schema violations, and categorical inconsistencies.
4. **Objective Reliability Scoring `[IMPLEMENTED]`**: Quantify dataset health using a weighted 0–100 Quality Score and A–F grade across core quality dimensions (`Completeness`, `Uniqueness`, `Validity`, `Consistency`).
5. **Interactive & Versioned Data Cleaning `[IMPLEMENTED]`**: Provide a non-destructive preview-and-commit cleaning pipeline supporting 11 transformation operations while preserving immutable dataset versions.
6. **Standardized Reporting `[IMPLEMENTED]`**: Generate downloadable PDF, Excel, and CSV quality reports for stakeholders and auditability.
7. **Enterprise Governance & RBAC `[RECOMMENDED]`**: Enforce role-based access control, persistent validation rule catalogs, and asynchronous background job workers across all modules.

---

## 3. Existing System and Proposed System

### 3.1 Existing System (Manual / Ad-Hoc Workflow)
- **Manual Scripts**: Analysts write one-off Python/Pandas or SQL scripts per dataset to check nulls, duplicates, and distributions.
- **No Standardization**: Quality metrics and severity thresholds vary by developer, making cross-dataset comparisons unreliable.
- **Lack of Versioning**: In-place spreadsheet or script edits overwrite raw data without audit trails or rollback capability.
- **Fragmented Reporting**: Findings are shared via screenshots or ad-hoc spreadsheets rather than structured, reproducible PDF/Excel reports.

### 3.2 Proposed System (DataGuard Platform)
- **Centralized Web Platform `[IMPLEMENTED]`**: Unified React + FastAPI workspace for dataset upload, inspection, cleaning, and reporting.
- **Automated Inspection Pipeline `[IMPLEMENTED]`**: Standardized profiling, quality checks, IQR/Z-score/Modified Z-score outlier detection, and weighted scoring.
- **Preview-Before-Commit Cleaning `[IMPLEMENTED]`**: Users inspect row/column diffs and summary impacts before committing a cleaned version.
- **Resilient Persistence `[IMPLEMENTED]`**: MongoDB Atlas / local MongoDB primary store with automatic transparent fallback to local SQLite (`SQLiteDatabase`) when MongoDB is unavailable.
- **Exportable Audit Reports `[IMPLEMENTED]`**: One-click generation and streaming download of PDF, XLSX, and CSV reports.

### 3.3 Comparison Table

| Dimension | Existing Manual Process | Proposed DataGuard System |
|-----------|------------------------|---------------------------|
| **Inspection Speed** | Hours of manual scripting per file | Automated API-driven profiling & checks `[IMPLEMENTED]` |
| **Quality Metric** | Subjective / inconsistent | Weighted 0–100 score + A–F grade `[IMPLEMENTED]` |
| **Data Cleaning** | Destructive in-place edits | Preview diff + versioned commit `[IMPLEMENTED]` |
| **Outlier Detection** | Ad-hoc plotting | IQR, Z-score, Modified Z-score `[IMPLEMENTED]` |
| **Reporting** | Manual slides/spreadsheets | Automated PDF, XLSX, CSV export `[IMPLEMENTED]` |
| **Database Resilience** | N/A | MongoDB + automatic SQLite fallback `[IMPLEMENTED]` |

---

## 4. Project Scope and Applications

### 4.1 Scope
- **In Scope `[IMPLEMENTED]`**:
  - User authentication (login, registration, JWT access/refresh tokens, active session check).
  - Multi-format dataset upload, metadata storage, paginated preview, version history, and soft deletion.
  - Automated column profiling, quality issue detection, quality scoring, and outlier analysis.
  - 11-operation data cleaning studio with before/after diff preview and versioned commit.
  - PDF, Excel, and CSV report generation and download.
  - CLI utilities for database seeding (`seed_users.py`), safe data clearing (`clear_data.py`), and full DB reset (`reset_db_tool.py`).
- **In Scope as UI Prototypes / Planned Backend Integration `[FRONTEND-PROTOTYPE]` / `[RECOMMENDED]`**:
  - Dedicated persistent workflows for Validation Rules CRUD, Duplicate Cluster resolution, Consistency normalization, Statistical Correlation Matrix, Visualization Studio, User Management RBAC, System Config, and Async Job Workers.
- **Out of Scope**:
  - Real-time streaming ingestion (Kafka/Spark Streaming), IoT sensor hardware integration, and automated deep-learning/LLM data synthesis.

### 4.2 Applications
1. **Machine Learning Pre-Processing**: Validating training/test CSVs for nulls, duplicates, scaling, and outliers before model training.
2. **Enterprise BI & Data Warehousing**: Quality-gating ingested vendor Excel/CSV feeds prior to warehouse loading.
3. **Academic & Research Data Validation**: Profiling survey and experimental datasets with reproducible PDF/Excel audit reports.
4. **Data Governance & Compliance**: Tracking dataset versions, quality scores, and issue remediation over time.

---

## 5. Complete Functional and Non-Functional Requirements

### 5.1 Functional Requirements

| Req ID | Requirement Description | Status |
|--------|-------------------------|--------|
| **FR-01** | Users shall register, log in, refresh JWT tokens, log out, and fetch their profile (`/api/v1/auth/*`). | `[IMPLEMENTED]` |
| **FR-02** | Authenticated users shall upload `.csv`, `.xlsx`, `.xls`, `.json`, and `.parquet` files within configured size (`MAX_UPLOAD_MB=50`), row (`MAX_ROWS=500000`), and column (`MAX_COLUMNS=500`) limits. | `[IMPLEMENTED]` |
| **FR-03** | The system shall compute SHA-256 checksums, store raw files under `STORAGE_ROOT`, and create Version 1 in `dataset_versions`. | `[IMPLEMENTED]` |
| **FR-04** | Users shall list datasets (paginated), view dataset metadata, preview rows/columns, inspect versions, and soft-delete datasets. | `[IMPLEMENTED]` |
| **FR-05** | Users shall trigger dataset profiling and retrieve column-level statistics, quantiles, histograms, and top values. | `[IMPLEMENTED]` |
| **FR-06** | Users shall trigger quality checks to detect missing values, duplicates, constant columns, and mixed-type columns, and retrieve severity-tagged issues. | `[IMPLEMENTED]` |
| **FR-07** | The system shall compute a weighted Quality Score (0–100) and grade (A–F) across quality dimensions. | `[IMPLEMENTED]` |
| **FR-08** | Users shall run outlier analysis (IQR, Z-score, Modified Z-score) and inspect flagged outlier columns and sample values. | `[IMPLEMENTED]` |
| **FR-09** | Users shall build a sequential cleaning pipeline (11 operation types), preview before/after diffs, and commit as a new dataset version or overwrite. | `[IMPLEMENTED]` |
| **FR-10** | Users shall generate, list, download (`pdf`, `xlsx`, `csv`), and delete quality reports. | `[IMPLEMENTED]` |
| **FR-11** | Administrators shall manage users, roles, system configuration, and custom validation rules via persistent APIs. | `[FRONTEND-PROTOTYPE]` / `[RECOMMENDED]` |

### 5.2 Non-Functional Requirements

| Category | Requirement Specification | Status |
|----------|---------------------------|--------|
| **Security** | Passwords hashed with `bcrypt` (72-byte UTF-8 safe); stateless JWT (`HS256`) access (60 min) and refresh (7 days) tokens; CORS restricted to `CORS_ORIGINS`. | `[IMPLEMENTED]` |
| **Reliability & Availability** | Automatic fallback from MongoDB (`3000ms` timeout) to local `SQLiteDatabase` (`dataguard.db`) ensures uninterrupted local operation. | `[IMPLEMENTED]` |
| **Performance** | Vectorized Pandas/NumPy/SciPy operations; React Query caching (`staleTime: 2m`, `retry: 1`); configurable upload/row/column caps. | `[IMPLEMENTED]` |
| **Maintainability** | Layered architecture (`api` → `services` → `repositories` → `database`), typed Pydantic schemas, and TypeScript strict interfaces. | `[IMPLEMENTED]` |
| **Usability** | Responsive Tailwind CSS dashboard with loading skeletons, toast notifications, interactive Recharts visualizations, and CSV/SVG exports. | `[IMPLEMENTED]` |
| **Scalability** | Offload heavy profiling/cleaning/reporting jobs to async background workers (`workers/`) for large datasets. | `[RECOMMENDED]` |

---

## 6. Complete User Roles and Permissions

In the current codebase, `UserCreate.role` and `UserRepository.create_user()` default to `"viewer"`, while `main.py` seeds `"admin"` users (`admin@dataguard.io`, `admin@buyerdna.com`, `user_gokul@dataguard.io`). Currently, `get_current_user()` enforces authentication (`is_active == True`) without role-based endpoint restrictions `[IMPLEMENTED]`. The table below defines the target RBAC matrix (`[RECOMMENDED]` for endpoint enforcement):

| Capability / Module | Admin (`admin`) | Data Analyst (`analyst`) `[RECOMMENDED]` | Viewer (`viewer`) |
|---------------------|-----------------|------------------------------------------|-------------------|
| Login / Profile / Logout | Yes `[IMPLEMENTED]` | Yes `[RECOMMENDED]` | Yes `[IMPLEMENTED]` |
| View Datasets, Profiles, Scores, Outliers | Yes `[IMPLEMENTED]` | Yes `[RECOMMENDED]` | Yes `[IMPLEMENTED]` |
| Upload & Delete Datasets | Yes `[IMPLEMENTED]` | Yes `[RECOMMENDED]` | No `[RECOMMENDED]` |
| Run Profiling, Quality Checks, Outlier Analysis | Yes `[IMPLEMENTED]` | Yes `[RECOMMENDED]` | No `[RECOMMENDED]` |
| Preview & Commit Cleaning Pipelines | Yes `[IMPLEMENTED]` | Yes `[RECOMMENDED]` | No `[RECOMMENDED]` |
| Generate & Download Reports | Yes `[IMPLEMENTED]` | Yes `[RECOMMENDED]` | Download Only `[RECOMMENDED]` |
| Manage Users & System Config (`/admin/*`) | Yes `[FRONTEND-PROTOTYPE]` | No `[RECOMMENDED]` | No `[RECOMMENDED]` |

---

## 7. All Modules and Submodules with Detailed Features

### 7.1 Backend Modules (`backend/app/`)
1. **Authentication & Security Module (`api/v1/endpoints/auth.py`, `services/auth_service.py`, `core/security.py`, `repositories/user_repo.py`)** `[IMPLEMENTED]`
   - JWT access/refresh token issuance, bcrypt password hashing, user registration, active-status validation, and `/me` profile retrieval.
2. **Dataset Management & Ingestion Module (`api/v1/endpoints/datasets.py`, `services/dataset_service.py`, `repositories/dataset_repo.py`)** `[IMPLEMENTED]`
   - Multi-format file upload (`csv`, `xlsx`, `xls`, `json`, `parquet`), extension & size validation, SHA-256 checksum, random hex storage key, paginated listing, row preview, version tracking, and soft deletion.
3. **Analytics & Inspection Engine (`analytics/` & `services/analysis_service.py`)** `[IMPLEMENTED]`
   - *Submodule 3a — Profiler (`profiler.py` / `analysis_service.py`)*: Type inference, null/unique counts, top-10 values, mean/std/min/Q1/median/Q3/max, skewness, kurtosis, 20-bin histograms, string length stats.
   - *Submodule 3b — Missing Value Analyzer (`missing_values.py`)*: Null, empty string `""`, and whitespace-only detection with severity (`high >=30%`, `medium >=10%`, `low`).
   - *Submodule 3c — Duplicate Detector (`duplicates.py`)*: Exact full-row and key-column-scoped duplicate detection and grouping.
   - *Submodule 3d — Outlier Engine (`outlier_engine.py` / `analysis_service.py`)*: IQR (`1.5`), Z-score (`3.0`), and Modified Z-score (`3.5` via MAD) numeric outlier detection.
   - *Submodule 3e — Range Validator (`range_validator.py`)*: Rule-based validation for `min_max`, `allowed_values`, `regex`, `required`, and `type`.
   - *Submodule 3f — Category Consistency Checker (`category_checker.py`)*: Low-cardinality string inspection for leading/trailing whitespace and case variants.
   - *Submodule 3g — Quality Scorer (`quality_scorer.py` / `analysis_service.py`)*: Weighted 0–100 quality score and A–F grade across Completeness, Uniqueness, Validity, and Consistency.
4. **Data Cleaning Studio Module (`api/v1/endpoints/jobs.py`, `services/cleaning_service.py`, `analytics/cleaning.py`)** `[IMPLEMENTED]`
   - Preview and commit 11 transformation operations (`drop_duplicates`, `fill_missing`, `drop_missing`, `rename_column`, `drop_column`, `change_dtype`, `trim_whitespace`, `replace_values`, `clip_outliers`, `normalize`, `standardize`) with version creation.
5. **Report Generation Module (`api/v1/endpoints/reports.py`, `services/report_service.py`, `analytics/report_generator.py`)** `[IMPLEMENTED]`
   - Generates multi-section PDF (`reportlab`), multi-sheet Excel (`xlsxwriter`/`openpyxl`), and flat CSV reports stored under `STORAGE_ROOT/reports/`, with streaming download and deletion.
6. **Database & Fallback Persistence Module (`core/database.py`, `core/sqlite_db.py`, `repositories/base.py`)** `[IMPLEMENTED]`
   - Async MongoDB Motor client with automatic fallback to `SQLiteDatabase` supporting MongoDB-style query operators (`$or`, `$and`, `$regex`, `$in`, `$gt`, `$set`, etc.).

### 7.2 Frontend Modules (`frontend/src/features/`)
1. **Auth (`features/auth/LoginPage.tsx`)** `[IMPLEMENTED]`: Zod-validated login form, quick-fill demo buttons, theme toggle, 3D particle canvas globe (`GlobeVisualization`), and offline fallback mode.
2. **Overview (`features/overview/OverviewPage.tsx`, `SettingsPage.tsx`)** `[IMPLEMENTED]` (KPIs/recent datasets) + `[FRONTEND-PROTOTYPE]` (trend/activity/settings): Executive cockpit with 6 KPI cards, `QualityTrendChart`, `IssueSeverityChart`, and workspace settings tabs.
3. **Datasets (`features/datasets/`)** `[IMPLEMENTED]` (Upload/Library/Management/Versions) + `[FRONTEND-PROTOTYPE]` (Comparison): 2-step upload with schema preview, searchable catalog, version ledger, and side-by-side dataset comparison.
4. **Profiling (`features/profiling/ProfilerPage.tsx`)** `[IMPLEMENTED]`: Type filters, expandable column rows, quantile metrics, `DistributionChart`, and CSV export.
5. **Quality (`features/quality/`)**:
   - `QualityInspectionPage.tsx` & `QualityScorePage.tsx` `[IMPLEMENTED]`: Live issue explorer, remediation modal, `QualityScoreGauge`, and 4-dimension score cards.
   - `MissingValuesPage.tsx`, `DuplicatesPage.tsx`, `ConsistencyPage.tsx`, `ValidationRulesPage.tsx`, `ValidationResultsPage.tsx` `[FRONTEND-PROTOTYPE]`: Interactive local-state inspection and rule management views.
6. **Outliers (`features/outliers/OutlierPage.tsx`)** `[IMPLEMENTED]`: Method selector (`iqr`, `zscore`, `modified_zscore`), Recharts `ScatterChart` with upper-bound `ReferenceLine`, and flagged rows table.
7. **Cleaning (`features/cleaning/CleaningStudioPage.tsx`)** `[IMPLEMENTED]`: Sequential operation pipeline builder, diff preview modal, and versioned commit.
8. **Processing (`features/processing/StatisticalAnalysisPage.tsx`, `VisualizationStudioPage.tsx`)** `[FRONTEND-PROTOTYPE]`: Descriptive statistical moments, Pearson correlation matrix, and interactive Bar/Line/Area chart studio with SVG export.
9. **Reports (`features/reports/ReportsPage.tsx`, `AnalysisHistoryPage.tsx`)** `[FRONTEND-PROTOTYPE]` (UI currently uses local state; `reportService` is ready for wiring): Report generation modal, format selector, and job history trace log.
10. **Admin (`features/admin/UserManagementPage.tsx`, `SystemConfigPage.tsx`)** `[FRONTEND-PROTOTYPE]`: User directory with status toggles and engine/infrastructure configuration panel.

---

## 8. Module-Wise Functionalities and Business Logic

> **Important Architectural Note `[IMPLEMENTED]`**: Currently, `backend/app/services/analysis_service.py`, `cleaning_service.py`, and `report_service.py` contain inline Pandas/SciPy/Scikit-learn/ReportLab/XlsxWriter implementations, while `backend/app/analytics/` provides a parallel modular engine (`AnalysisEngine`, `DataCleaner`, `ReportGenerator`). Consolidating services to delegate directly to `app/analytics/` is recommended in Phase 7 (`[RECOMMENDED]`).

1. **Dataset Upload & Guardrails (`DatasetService.upload_dataset`) `[IMPLEMENTED]`**:
   - Validates file extension against `{".csv", ".xlsx", ".xls", ".json", ".parquet"}`.
   - Enforces file size `<= settings.MAX_UPLOAD_MB * 1024 * 1024` (HTTP 413 on breach).
   - Reads DataFrame and enforces `len(df) <= settings.MAX_ROWS` and `len(df.columns) <= settings.MAX_COLUMNS` (HTTP 422 on breach).
   - Computes SHA-256 hash, persists file to `STORAGE_ROOT/<hex_key>.<ext>`, inserts dataset + version 1 (`status="ready"`).
2. **Quality Scoring Logic (`_compute_quality_score` / `QualityScorer`) `[IMPLEMENTED]`**:
   - Computes 4 core dimension scores (0–100):
     - **Completeness**: Penalized by overall null cell percentage.
     - **Uniqueness**: Penalized by duplicate row percentage.
     - **Validity**: Penalized by mixed-type columns and constant columns (or rule violations in `RangeValidator`).
     - **Consistency**: Penalized by categorical whitespace/case variants and structural anomalies.
   - Maps overall weighted score to Grade: `A` (>=90), `B` (>=80), `C` (>=70), `D` (>=60), `F` (<60) in `analysis_service.py` (or `Excellent`/`Good`/`Needs Attention`/`Poor` in `QualityScorer`).
3. **Outlier Detection Logic `[IMPLEMENTED]`**:
   - **IQR**: Outliers are values `< Q1 - 1.5 * IQR` or `> Q3 + 1.5 * IQR`.
   - **Z-Score** (`OutlierEngine`): Outliers have `|(x - mean) / std| > 3.0`.
   - **Modified Z-Score** (`OutlierEngine`): Uses Median Absolute Deviation (`MAD`), flagging `|0.6745 * (x - median) / MAD| > 3.5`.
4. **Cleaning Pipeline Execution (`CleaningService`) `[IMPLEMENTED]`**:
   - Applies ordered `CleaningOperation` items sequentially to a copy of the dataset DataFrame.
   - Uses `sklearn.preprocessing.MinMaxScaler` for `normalize` and `StandardScaler` for `standardize`.
   - `preview_cleaning` computes row/column deltas and sample before/after diffs without writing to disk.
   - `commit_cleaning` writes the transformed file to `STORAGE_ROOT` and inserts a new `dataset_versions` record (`version + 1`) when `save_as_new_version=True`.

---

## 9. Complete End-to-End Project Workflow

1. **Authentication**: User navigates to `/login`, submits credentials → `POST /api/v1/auth/login` returns JWT `access_token` and `refresh_token` → `GET /api/v1/auth/me` loads user profile → Frontend unlocks `ProtectedRoute` and loads `ActiveDatasetProvider`.
2. **Dataset Ingestion**: User opens `/upload`, drops a dataset file → `POST /api/v1/datasets/upload` validates format/limits, stores file, creates Version 1 → `GET /api/v1/datasets/{id}/preview` renders inferred schema & sample rows.
3. **Profiling & Quality Inspection**: User triggers profiling (`POST /api/v1/datasets/{id}/profile`) and quality checks (`POST /api/v1/datasets/{id}/quality-check`) → Results stored in `profiling_results`, `quality_issues`, `quality_scores`, and `analysis_jobs` → Frontend displays `ProfilerPage`, `QualityInspectionPage`, and `QualityScorePage`.
4. **Outlier Detection**: User selects detection method on `/datasets/:id/outliers` → `POST /api/v1/datasets/{id}/outlier-analysis` → `OutlierPage` renders scatter plot and flagged rows.
5. **Data Cleaning & Versioning**: User builds cleaning pipeline on `CleaningStudioPage` → `POST /api/v1/datasets/{id}/clean/preview` verifies row/column diffs → `POST /api/v1/datasets/{id}/clean/commit` saves cleaned file and increments dataset version.
6. **Report Export**: User requests report on `/reports` → `POST /api/v1/reports` builds PDF/XLSX/CSV file → `GET /api/v1/reports/{id}/download` streams report to browser.

---

## 10. User-Wise Workflows and System Process Flows

### 10.1 Admin / Data Analyst Workflow
1. Log in via `/login` using valid credentials (e.g., seeded admin `admin@dataguard.io`).
2. Upload raw dataset on `/upload` and inspect initial schema preview.
3. Run Profiling, Quality Checks, and Outlier Analysis from the inspection views.
4. Review critical/high issues and build a multi-step cleaning pipeline in Cleaning Studio.
5. Preview cleaning impact, commit Version 2, and re-run Quality Score to verify improvement.
6. Generate and download a PDF or Excel quality report for documentation/stakeholders.

### 10.2 Viewer Workflow
1. Log in via `/login` with viewer credentials.
2. Select an existing dataset from the header selector (`ActiveDatasetContext`) or `/datasets`.
3. Inspect Overview KPIs, Profiling distributions, Quality Score breakdown, Outliers, and download existing reports.

---

## 11. Recommended Technology Stack with Technical Justification

| Layer | Technology (Exact Version) | Technical Justification |
|-------|---------------------------|-------------------------|
| **Frontend Framework** | React `^18.3.1` + TypeScript `^5.4.5` `[IMPLEMENTED]` | Strong component reusability, compile-time type safety for complex profiling/issue payloads, and large ecosystem. |
| **Build Tool & Styling** | Vite `^5.3.1` + Tailwind CSS `^3.4.4` `[IMPLEMENTED]` | Sub-second HMR dev server and utility-first responsive enterprise UI styling. |
| **Server State & Forms** | TanStack Query `^5.40.0`, React Hook Form `^7.52.0`, Zod `^3.23.8` `[IMPLEMENTED]` | Automatic request caching, job polling (`useJobStatus`), and declarative schema validation. |
| **Data Visualization** | Recharts `^2.12.7` + Lucide React `^0.396.0` `[IMPLEMENTED]` | Composable SVG charts (bar, line, area, scatter) ideal for histograms, trends, and outlier plots. |
| **Backend Framework** | FastAPI `0.111.0` + Uvicorn `0.29.0` `[IMPLEMENTED]` | High-performance async Python ASGI framework with automatic OpenAPI/Swagger (`/docs`) and Pydantic v2 validation. |
| **Database & Fallback** | MongoDB (`motor 3.4.0`, `pymongo 4.7.2`) + `sqlite3` fallback `[IMPLEMENTED]` | Flexible document schema for dynamic column profiles/issues, plus zero-config offline SQLite resilience. |
| **Analytics & ML** | Pandas `2.2.2`, NumPy `1.26.4`, SciPy `1.13.0`, Statsmodels `0.14.2`, Scikit-learn `1.5.0` `[IMPLEMENTED]` | Industry-standard vectorized data manipulation, statistical moments, and `MinMaxScaler`/`StandardScaler` preprocessing. |
| **Reporting** | ReportLab `4.2.2`, OpenPyXL `3.1.3`, XlsxWriter `3.2.0` `[IMPLEMENTED]` | Programmatic generation of formatted multi-page PDFs and multi-sheet Excel workbooks. |
| **Security** | `python-jose[cryptography] 3.3.0`, `passlib[bcrypt] 1.7.4` `[IMPLEMENTED]` | Standards-compliant HS256 JWT tokens and salted bcrypt password hashing. |

---

## 12. Complete System Architecture

DataGuard follows a **3-Tier Decoupled Web Architecture**:
1. **Presentation Tier (React SPA)**: Served by Vite (dev) or static web server/Nginx (prod). Communicates exclusively over HTTPS/REST JSON and `multipart/form-data` via Axios (`apiClient`) with Bearer JWT injection and 401 auto-logout interception.
2. **Application & Analytics Tier (FastAPI)**: Exposes `/api/v1/*` endpoints, validates payloads with Pydantic v2, executes business logic in `services/`, runs Pandas/NumPy/SciPy/Scikit-learn analytics, and stores uploaded/generated artifacts on local filesystem (`STORAGE_ROOT`).
3. **Persistence Tier (MongoDB + SQLite Fallback)**: Stores users, datasets, versions, jobs, profiling results, quality issues, quality scores, and reports in MongoDB (`DataGuard` / `dataguard`), transparently falling back to `backend/dataguard.db` (`SQLiteDatabase`) if MongoDB is unreachable at startup.

---

## 13. Frontend Architecture and Folder Structure

### 13.1 Architectural Patterns `[IMPLEMENTED]`
- **Feature-Based Modular Structure**: Pages and domain components are grouped under `frontend/src/features/<domain>/`.
- **Server State Caching**: `QueryClientProvider` (`staleTime: 2m`, `retry: 1`, `refetchOnWindowFocus: false`) with query key factories (`datasetKeys` in `hooks/useDatasets.ts`).
- **Global Active Dataset Context**: `ActiveDatasetProvider` (`context/ActiveDatasetContext.tsx`) loads the user's dataset list and synchronizes `activeDatasetId` across inspection pages.
- **API Adaptation Layer**: `services/datasetService.ts` and `services/reportService.ts` map backend snake_case payloads to frontend TypeScript interfaces (`adaptDatasetPreview`, `adaptProfilingResult`, `adaptQualityIssue`, `adaptQualityScore`, `adaptOutlierResults`, `adaptCleaningOperations`, `adaptCleaningPreview`).

### 13.2 Frontend Folder Structure `[IMPLEMENTED]`

```text
frontend/
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
├── .env / .env.example
└── src/
    ├── main.tsx                        # BrowserRouter + QueryClientProvider entrypoint
    ├── vite-env.d.ts
    ├── app/
    │   └── App.tsx                     # ProtectedRoute + AppLayout + all 24 route definitions
    ├── components/
    │   ├── charts/                     # DistributionChart, IssueSeverityChart, QualityTrendChart
    │   ├── enterprise/                 # EnterpriseSidebar, EnterpriseHeader, EnterpriseDataTable, etc.
    │   ├── layout/                     # AppLayout (active), Header & Sidebar (legacy)
    │   └── ui/                         # Badge, GlassCard, LoadingSkeleton, QualityScoreGauge
    ├── context/
    │   └── ActiveDatasetContext.tsx    # Active dataset selection & list state
    ├── features/
    │   ├── admin/                      # UserManagementPage, SystemConfigPage
    │   ├── auth/                       # LoginPage (with GlobeVisualization & Zod schema)
    │   ├── cleaning/                   # CleaningStudioPage
    │   ├── datasets/                   # DatasetManagementPage, UploadPage, DatasetLibraryPage, DatasetVersionsPage, ComparisonPage
    │   ├── outliers/                   # OutlierPage
    │   ├── overview/                   # OverviewPage, SettingsPage
    │   ├── processing/                 # StatisticalAnalysisPage, VisualizationStudioPage
    │   ├── profiling/                  # ProfilerPage
    │   ├── quality/                    # QualityInspectionPage, QualityScorePage, MissingValuesPage, DuplicatesPage, ConsistencyPage, ValidationRulesPage, ValidationResultsPage
    │   └── reports/                    # ReportsPage, AnalysisHistoryPage
    ├── hooks/
    │   ├── useAuth.ts                  # Auth state wrapper
    │   └── useDatasets.ts              # React Query hooks & job polling
    ├── services/
    │   ├── api.ts                      # Axios instance + Bearer & 401 interceptors
    │   ├── authService.ts              # Auth API calls & localStorage session
    │   ├── datasetService.ts           # Dataset, profiling, quality, outlier, cleaning APIs
    │   └── reportService.ts            # Report CRUD & blob download
    ├── styles/                         # Tailwind & global CSS
    └── types/
        └── index.ts                    # Shared TypeScript interfaces
```

---

## 14. Backend Architecture and Folder Structure

### 14.1 Architectural Patterns `[IMPLEMENTED]`
- **Application Factory**: `create_app()` in `backend/app/main.py` configures CORS, mounts `api_router`, registers global exception handlers (`RequestValidationError`, `HTTPException`, `Exception`), and manages DB startup/shutdown + default user seeding via `lifespan()`.
- **Layered Separation**:
  - `api/v1/endpoints/` (HTTP transport, status codes, dependency injection)
  - `schemas/` (Pydantic v2 request/response validation)
  - `services/` (business orchestration & file storage)
  - `analytics/` (reusable Pandas/NumPy/SciPy inspection & cleaning engines)
  - `repositories/` (`BaseRepository` + specialized MongoDB/SQLite CRUD)
  - `core/` (`Settings`, `database.py`, `sqlite_db.py`, `security.py`)

### 14.2 Backend Folder Structure `[IMPLEMENTED]`

```text
backend/
├── .env / .env.example
├── requirements.txt
├── clear_data.py                       # Safe CLI utility to clear datasets/reports/storage
├── reset_db_tool.py                    # Full DB purge + admin re-seed CLI utility
├── seed_users.py                       # Default user seeder CLI script
└── app/
    ├── main.py                         # FastAPI app factory, lifespan, /health, error handlers
    ├── api/v1/
    │   ├── router.py                   # /api/v1 aggregator
    │   └── endpoints/
    │       ├── auth.py                 # /auth/* endpoints
    │       ├── datasets.py             # /datasets/* endpoints
    │       ├── jobs.py                 # /datasets/{id}/* analysis/cleaning & /jobs/* endpoints
    │       └── reports.py              # /reports/* endpoints
    ├── analytics/                      # Modular inspection, cleaning & reporting engines
    │   ├── engine.py, profiler.py, missing_values.py, duplicates.py
    │   ├── outlier_engine.py, range_validator.py, category_checker.py
    │   ├── quality_scorer.py, cleaning.py, report_generator.py
    ├── core/
    │   ├── config.py                   # Pydantic BaseSettings
    │   ├── database.py                 # Motor MongoDB + SQLite fallback manager
    │   ├── sqlite_db.py                # Motor-compatible async SQLite document store
    │   └── security.py                 # bcrypt + HS256 JWT + get_current_user
    ├── models/
    │   └── collections.py              # MongoDB collection name constants
    ├── repositories/
    │   ├── base.py, user_repo.py, dataset_repo.py, analysis_repo.py
    ├── schemas/
    │   ├── auth.py, dataset.py, analysis.py, cleaning.py, report.py
    ├── services/
    │   ├── auth_service.py, dataset_service.py, analysis_service.py
    │   ├── cleaning_service.py, report_service.py
    └── tests/
        └── test_analytics.py           # Analytics unit/integration test suite
```

---

## 15. Database Architecture and Complete Schema

DataGuard uses **MongoDB** (`motor` async driver) as its primary document database (`Settings.MONGODB_DATABASE`), with an automatic fallback to **SQLite** (`backend/dataguard.db` via `SQLiteDatabase`) if MongoDB cannot be reached within 3 seconds `[IMPLEMENTED]`.

### 15.1 Collection Inventory (`backend/app/models/collections.py`)

| Collection Constant | Collection Name | Current Usage Status |
|---------------------|-----------------|----------------------|
| `USERS` | `users` | Active `[IMPLEMENTED]` |
| `DATASETS` | `datasets` | Active `[IMPLEMENTED]` |
| `DATASET_VERSIONS` | `dataset_versions` | Active `[IMPLEMENTED]` |
| `ANALYSIS_JOBS` | `analysis_jobs` | Active `[IMPLEMENTED]` |
| `PROFILING_RESULTS` | `profiling_results` | Active `[IMPLEMENTED]` |
| `QUALITY_ISSUES` | `quality_issues` | Active `[IMPLEMENTED]` |
| `QUALITY_SCORES` | `quality_scores` | Active `[IMPLEMENTED]` |
| `REPORTS` | `reports` | Active `[IMPLEMENTED]` |
| `ROLES`, `WORKSPACES`, `VALIDATION_RULES`, `CLEANING_JOBS`, `AUDIT_LOGS` | `roles`, `workspaces`, `validation_rules`, `cleaning_jobs`, `audit_logs` | Defined in `collections.py`; reserved for Phase 7 `[RECOMMENDED]` |

### 15.2 Document Schemas (JSON Structure)

#### `users`
```json
{
  "_id": "ObjectId",
  "email": "admin@dataguard.io",
  "hashed_password": "$2b$12$...",
  "full_name": "DataGuard Admin",
  "role": "admin | viewer | analyst",
  "is_active": true,
  "created_at": "2026-12-04T12:00:00+00:00",
  "updated_at": "2026-12-04T12:00:00+00:00"
}
```

#### `datasets` & `dataset_versions`
```json
// datasets
{
  "_id": "ObjectId",
  "name": "customer_churn.csv",
  "description": "Q4 customer dataset",
  "workspace_id": "default",
  "owner_id": "user_id_str",
  "file_format": "csv",
  "current_version": 1,
  "row_count": 10000,
  "column_count": 14,
  "file_size_bytes": 1048576,
  "status": "ready",
  "is_deleted": false,
  "created_at": "ISO-8601",
  "updated_at": "ISO-8601"
}

// dataset_versions
{
  "_id": "ObjectId",
  "dataset_id": "dataset_id_str",
  "version_number": 1,
  "storage_path": "./storage/a1b2c3d4.csv",
  "checksum_sha256": "sha256_hex",
  "row_count": 10000,
  "column_count": 14,
  "file_size_bytes": 1048576,
  "cleaning_operations": [],
  "created_by": "user_id_str",
  "created_at": "ISO-8601"
}
```

#### `analysis_jobs`, `profiling_results`, `quality_issues`, `quality_scores`, `reports`
- **`analysis_jobs`**: `_id`, `dataset_id`, `version_number`, `job_type` (`profiling | quality_checks | outlier_analysis | cleaning`), `status` (`pending | running | completed | failed`), `error_message`, `outlier_result` (optional embedded outlier payload), `created_by`, `created_at`, `completed_at`.
- **`profiling_results`**: `_id`, `dataset_id`, `job_id`, `version_number`, `row_count`, `column_count`, `columns` (array of `ColumnStats`: `name`, `dtype`, `null_count`, `null_percentage`, `unique_count`, `unique_percentage`, `mean`, `std`, `min`, `q1`, `median`, `q3`, `max`, `skewness`, `kurtosis`, `histogram`, `top_values`), `created_at`.
- **`quality_issues`**: `_id`, `dataset_id`, `job_id`, `issue_type`, `severity` (`critical | high | medium | low | info`), `column_name`, `affected_rows`, `description`, `recommendation`, `created_at`.
- **`quality_scores`**: `_id`, `dataset_id`, `job_id`, `overall_score` (0–100), `grade` (`A–F`), `dimensions` (`completeness`, `uniqueness`, `validity`, `consistency`), `created_at`.
- **`reports`**: `_id`, `dataset_id`, `title`, `format` (`pdf | xlsx | csv`), `sections` (list), `status` (`generating | ready | failed`), `file_path`, `file_size_bytes`, `created_by`, `created_at`.

---

## 16. Entity Relationships and Data Dictionary

### 16.1 Entity Relationships
- One **User** (`users._id`) owns many **Datasets** (`datasets.owner_id`), triggers many **AnalysisJobs**, and generates many **Reports**.
- One **Dataset** (`datasets._id`) has many **DatasetVersions** (`dataset_versions.dataset_id`), many **AnalysisJobs** (`analysis_jobs.dataset_id`), and many **Reports** (`reports.dataset_id`).
- One **AnalysisJob** (`analysis_jobs._id`) produces one **ProfilingResult** (if `profiling`), zero or more **QualityIssues** and one **QualityScore** (if `quality_checks`), or one embedded `outlier_result` (if `outlier_analysis`).

### 16.2 Core Data Dictionary

| Field | Collection | Type | Constraints / Description |
|-------|-----------|------|---------------------------|
| `_id` | All | `ObjectId` / `str` | Primary unique identifier |
| `email` | `users` | `string` | Unique user email used for JWT login |
| `role` | `users` | `string` | `"admin"` (seeded) or `"viewer"` (default) |
| `checksum_sha256` | `dataset_versions` | `string` | 64-char hex SHA-256 digest of stored file |
| `version_number` | `dataset_versions` | `integer` | Sequential version (`1, 2, ...`) per dataset |
| `overall_score` | `quality_scores` | `float` | Weighted reliability score (`0.0`–`100.0`) |
| `severity` | `quality_issues` | `enum` | `critical`, `high`, `medium`, `low`, `info` |
| `format` | `reports` | `enum` | `pdf`, `xlsx`, `csv` |

---

## 17. Complete API Specification with Endpoints and Request/Response Examples

Base URL: `http://127.0.0.1:8000/api/v1` (Health check at `GET /health`). All endpoints except `/health`, `/auth/login`, `/auth/register`, and `/auth/refresh` require `Authorization: Bearer <access_token>` `[IMPLEMENTED]`.

### 17.1 Complete Endpoint Catalog

| Group | Method & Path | Handler | Status Code |
|-------|---------------|---------|-------------|
| **System** | `GET /health` | `health` | `200` |
| **Auth** | `POST /api/v1/auth/login` | `login` | `200` |
| **Auth** | `POST /api/v1/auth/register` | `register` | `201` |
| **Auth** | `POST /api/v1/auth/refresh` | `refresh_token` | `200` |
| **Auth** | `POST /api/v1/auth/logout` | `logout` | `204` |
| **Auth** | `GET /api/v1/auth/me` | `me` | `200` |
| **Datasets** | `POST /api/v1/datasets/upload` & `POST /api/v1/datasets` | `upload_dataset` | `201` |
| **Datasets** | `GET /api/v1/datasets` | `list_datasets` | `200` |
| **Datasets** | `GET /api/v1/datasets/{dataset_id}` | `get_dataset` | `200` |
| **Datasets** | `GET /api/v1/datasets/{dataset_id}/preview` | `preview_dataset` | `200` |
| **Datasets** | `GET /api/v1/datasets/{dataset_id}/versions` | `list_dataset_versions` | `200` |
| **Datasets** | `DELETE /api/v1/datasets/{dataset_id}` | `delete_dataset` | `204` |
| **Analytics** | `POST /api/v1/datasets/{dataset_id}/profile` | `start_profiling` | `202` |
| **Analytics** | `GET /api/v1/datasets/{dataset_id}/profile` | `get_profiling_results` | `200` |
| **Analytics** | `POST /api/v1/datasets/{dataset_id}/quality-check` | `run_quality_checks` | `202` |
| **Analytics** | `GET /api/v1/datasets/{dataset_id}/quality-issues` | `get_quality_issues_for_dataset` | `200` |
| **Analytics** | `GET /api/v1/datasets/{dataset_id}/quality-score` | `get_quality_score` | `200` |
| **Analytics** | `POST /api/v1/datasets/{dataset_id}/outlier-analysis` | `run_outlier_analysis` | `202` |
| **Analytics** | `GET /api/v1/datasets/{dataset_id}/outliers` | `get_outlier_results` | `200` |
| **Cleaning** | `POST /api/v1/datasets/{dataset_id}/clean/preview` | `preview_cleaning` | `200` |
| **Cleaning** | `POST /api/v1/datasets/{dataset_id}/clean/commit` | `commit_cleaning` | `200` |
| **Jobs** | `GET /api/v1/jobs/{job_id}` | `get_job` | `200` |
| **Jobs** | `GET /api/v1/jobs/{job_id}/issues` | `get_quality_issues_by_job` | `200` |
| **Reports** | `GET /api/v1/reports` | `list_reports` | `200` |
| **Reports** | `POST /api/v1/reports` | `create_report` | `201` |
| **Reports** | `GET /api/v1/reports/{report_id}` | `get_report` | `200` |
| **Reports** | `GET /api/v1/reports/{report_id}/download` | `download_report` | `200` (Stream) |
| **Reports** | `DELETE /api/v1/reports/{report_id}` | `delete_report` | `204` |

### 17.2 Key Request & Response Examples

#### `POST /api/v1/auth/login`
```json
// Request
{
  "email": "admin@dataguard.io",
  "password": "dataguard123"
}

// Response (200 OK)
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "expires_in": 3600
}
```

#### `POST /api/v1/datasets/{dataset_id}/clean/preview`
```json
// Request
{
  "operations": [
    { "operation": "drop_duplicates", "columns": [], "params": {} },
    { "operation": "fill_missing", "columns": ["age"], "params": { "strategy": "median" } }
  ]
}

// Response (200 OK)
{
  "rows_before": 1000,
  "rows_after": 985,
  "columns_before": 12,
  "columns_after": 12,
  "column_diffs": [
    { "column": "age", "nulls_before": 42, "nulls_after": 0 }
  ],
  "preview_rows": [ { "id": 1, "age": 34.0 } ]
}
```

---

## 18. Complete UI/UX Page and Screen Specifications

All protected pages render inside `AppLayout` (`EnterpriseSidebar` + `EnterpriseHeader` + `<Outlet />`) `[IMPLEMENTED]`:

| Route | Page Component | Status | Primary UI Capabilities |
|-------|----------------|--------|-------------------------|
| `/login` | `LoginPage` | `[IMPLEMENTED]` | Email/password login, Zod validation, demo quick-fill, 3D particle globe |
| `/` | `OverviewPage` | `[IMPLEMENTED]` (partial) | 6 KPI cards, QualityTrendChart, IssueSeverityChart, recent datasets |
| `/upload` | `UploadPage` | `[IMPLEMENTED]` | 2-step drag-and-drop upload (`.csv`/`.xlsx`/`.json`/`.parquet`) + schema preview |
| `/datasets`, `/datasets/overview` | `DatasetLibraryPage`, `DatasetManagementPage` | `[IMPLEMENTED]` | Searchable table, KPIs, bulk JSON export, soft delete |
| `/datasets/versions`, `/datasets/:id/versions` | `DatasetVersionsPage` | `[IMPLEMENTED]` | Version ledger & rollback confirmation dialog |
| `/quality/profiling`, `/datasets/:id/profile` | `ProfilerPage` | `[IMPLEMENTED]` | Column type filters, quantiles, `DistributionChart`, CSV export |
| `/quality/assessment`, `/datasets/:id/quality` | `QualityInspectionPage` | `[IMPLEMENTED]` | Severity/type filters, remediation modal, CSV export |
| `/datasets/:id/score` | `QualityScorePage` | `[IMPLEMENTED]` | `QualityScoreGauge` + 4 dimension breakdown cards |
| `/processing/outliers`, `/datasets/:id/outliers` | `OutlierPage` | `[IMPLEMENTED]` | Method selector (`iqr`/`zscore`/`modified_zscore`), Recharts `ScatterChart` |
| `/processing/preprocessing`, `/datasets/:id/clean` | `CleaningStudioPage` | `[IMPLEMENTED]` | Operation pipeline builder, diff preview modal, version commit |
| `/quality/missing-values`, `/quality/duplicates`, `/quality/consistency`, `/quality/validation-rules`, `/quality/validation-results` | `MissingValuesPage`, `DuplicatesPage`, `ConsistencyPage`, `ValidationRulesPage`, `ValidationResultsPage` | `[FRONTEND-PROTOTYPE]` | Local-state imputation, deduplication clusters, consistency & rule CRUD |
| `/processing/statistics`, `/processing/visualization`, `/comparisons` | `StatisticalAnalysisPage`, `VisualizationStudioPage`, `ComparisonPage` | `[FRONTEND-PROTOTYPE]` | Descriptive moments, Pearson correlation, Bar/Line/Area studio, dataset diff |
| `/reports`, `/reports/history` | `ReportsPage`, `AnalysisHistoryPage` | `[FRONTEND-PROTOTYPE]` | Report generation modal & job history trace log |
| `/admin/users`, `/admin/system`, `/settings` | `UserManagementPage`, `SystemConfigPage`, `SettingsPage` | `[FRONTEND-PROTOTYPE]` | User status toggles, engine configuration, workspace settings tabs |

---

## 19. Authentication, Authorization and Security Architecture

1. **Password Security (`backend/app/core/security.py`) `[IMPLEMENTED]`**: Passwords are encoded to UTF-8 (truncated to 72 bytes per bcrypt specification) and hashed with random salts via `bcrypt.hashpw`.
2. **JWT Token Lifecycle `[IMPLEMENTED]`**:
   - `create_access_token()` signs `{ "sub": user_id, "type": "access", "exp": now + 60m }` with `HS256` and `settings.JWT_SECRET_KEY`.
   - `create_refresh_token()` signs `{ "sub": user_id, "type": "refresh", "exp": now + 7d }`.
   - `get_current_user()` validates token signature, checks `type == "access"`, verifies user exists in `users`, and checks `is_active == True`.
3. **Frontend Token Handling (`frontend/src/services/api.ts`) `[IMPLEMENTED]`**:
   - Attaches `Authorization: Bearer <access_token>` on every API request.
   - Intercepts `401 Unauthorized` responses to clear `access_token`, `refresh_token`, and `user` from `localStorage` and redirect to `/login`.
4. **CORS & Upload Guardrails `[IMPLEMENTED]`**:
   - `CORSMiddleware` restricts origins to `settings.CORS_ORIGINS`.
   - File uploads enforce extension allowlists, byte-size limits, row/column caps, and randomized hex filenames to prevent path traversal.
5. **Recommended Security Enhancements `[RECOMMENDED]`**:
   - Add role-checking dependencies (`require_role("admin")`) in `security.py`.
   - Replace hardcoded credentials in `backend/reset_db_tool.py` with `settings.MONGODB_URI` (already implemented cleanly in `backend/clear_data.py`).
   - Disable offline mock login fallback in production builds.

---

## 20. AI/ML, Statistical & Third-Party Integrations

- **Machine Learning / Preprocessing (`scikit-learn 1.5.0`) `[IMPLEMENTED]`**: `MinMaxScaler` and `StandardScaler` in `CleaningService` for feature normalization and standardization. *(Note: No Isolation Forest, deep learning, or LLM/IoT integrations exist in the codebase.)*
- **Statistical Computing (`scipy 1.13.0`, `numpy 1.26.4`, `pandas 2.2.2`, `statsmodels 0.14.2`) `[IMPLEMENTED]`**: Skewness, kurtosis, quantile/IQR bounds, Z-score, Modified Z-score (MAD), and 20-bin histograms.
- **Document & Spreadsheet Generation (`reportlab 4.2.2`, `openpyxl 3.1.3`, `xlsxwriter 3.2.0`) `[IMPLEMENTED]`**: Automated PDF, Excel, and CSV report export.
- **Cloud Database (`MongoDB Atlas`) `[IMPLEMENTED]`**: Remote document persistence via `motor`/`pymongo`, with local `sqlite3` fallback.

---

## 21. System Diagrams using Mermaid

### 21.1 Complete End-to-End Project Workflow
```mermaid
flowchart TD
    A["User Logs In (/login)"] --> B["Upload Dataset (.csv, .xlsx, .json, .parquet)"]
    B --> C["Schema Preview & Version 1 Created"]
    C --> D["Run Column Profiling"]
    D --> E["Run Quality Checks & Quality Score"]
    E --> F["Run Outlier Analysis (IQR / Z-Score / MAD)"]
    F --> G{"Quality Score Acceptable?"}
    G -- "No" --> H["Build Cleaning Pipeline & Preview Diff"]
    H --> I["Commit Cleaned Dataset (Version N+1)"]
    I --> D
    G -- "Yes" --> J["Generate Quality Report (PDF / XLSX / CSV)"]
    J --> K["Download & Archive Report"]
```

### 21.2 System Architecture
```mermaid
flowchart LR
    subgraph Client["Presentation Tier (React 18 + Vite)"]
        UI["Feature Pages & Recharts UI"]
        RQ["TanStack React Query + Axios"]
    end

    subgraph Server["Application Tier (FastAPI + Uvicorn)"]
        API["API v1 Routers (/api/v1/*)"]
        SVC["Services & Analytics Engine (Pandas/SciPy/Sklearn)"]
        REP["Report Builders (ReportLab/XlsxWriter)"]
        FS["Local Storage (STORAGE_ROOT)"]
    end

    subgraph Data["Persistence Tier"]
        MDB[("MongoDB / Atlas (Primary)")]
        SQL[("SQLite dataguard.db (Fallback)")]
    end

    UI --> RQ
    RQ -- "HTTPS / Bearer JWT" --> API
    API --> SVC
    API --> REP
    SVC --> FS
    REP --> FS
    SVC --> MDB
    SVC -. "Auto-Fallback" .-> SQL
```

### 21.3 Module Interaction
```mermaid
flowchart TD
    Auth["Auth Module"] --> Datasets["Dataset Management Module"]
    Datasets --> Profiler["Profiling Engine"]
    Datasets --> Quality["Quality Inspection & Scorer"]
    Datasets --> Outliers["Outlier Engine"]
    Profiler --> Cleaning["Cleaning Studio"]
    Quality --> Cleaning
    Outliers --> Cleaning
    Cleaning --> Versions["Dataset Versioning"]
    Quality --> Reports["Report Generator"]
    Profiler --> Reports
```

### 21.4 User Activity Diagram
```mermaid
stateDiagram-v2
    [*] --> Unauthenticated
    Unauthenticated --> Authenticated: Valid JWT Login
    Authenticated --> DatasetSelected: Upload or Select Dataset
    DatasetSelected --> Inspecting: Trigger Profile / Quality / Outliers
    Inspecting --> PreviewingClean: Configure Cleaning Operations
    PreviewingClean --> VersionCommitted: Commit Cleaning Pipeline
    VersionCommitted --> Inspecting: Re-evaluate Quality Score
    Inspecting --> ReportExported: Generate & Download Report
    ReportExported --> [*]
```

### 21.5 Data Flow Diagram (DFD)
```mermaid
flowchart LR
    User["Authenticated User"] -- "Raw File + Metadata" --> Ingest["Dataset Service"]
    Ingest -- "Raw File Bytes" --> Storage["STORAGE_ROOT"]
    Ingest -- "Metadata + V1" --> DB[("MongoDB / SQLite")]
    Storage -- "DataFrame" --> Engine["Analytics & Cleaning Engine"]
    Engine -- "Profiles, Issues, Scores" --> DB
    Engine -- "Cleaned File + V(N+1)" --> Storage
    DB -- "Aggregated Metrics" --> ReportGen["Report Service"]
    ReportGen -- "PDF / XLSX / CSV" --> User
```

### 21.6 Database Relationships (ER Diagram)
```mermaid
erDiagram
    USERS ||--o{ DATASETS : owns
    USERS ||--o{ ANALYSIS_JOBS : triggers
    USERS ||--o{ REPORTS : generates
    DATASETS ||--|{ DATASET_VERSIONS : has_versions
    DATASETS ||--o{ ANALYSIS_JOBS : analyzed_by
    DATASETS ||--o{ REPORTS : summarized_in
    ANALYSIS_JOBS ||--o| PROFILING_RESULTS : produces
    ANALYSIS_JOBS ||--o{ QUALITY_ISSUES : detects
    ANALYSIS_JOBS ||--o| QUALITY_SCORES : computes
```

### 21.7 API Communication Sequence
```mermaid
sequenceDiagram
    participant U as React UI
    participant A as Axios apiClient
    participant F as FastAPI Router
    participant S as AnalysisService
    participant D as MongoDB / SQLite

    U->>A: Trigger Quality Check
    A->>F: POST /api/v1/datasets/{id}/quality-check (Bearer JWT)
    F->>S: run_quality_checks(dataset_id)
    S->>D: Create AnalysisJob (running)
    S->>S: Compute issues & 4-dimension score
    S->>D: Save QualityIssues, QualityScore & Job (completed)
    F-->>A: 202 Accepted (JobResponse)
    A-->>U: Render QualityInspectionPage & QualityScorePage
```

### 21.8 Authentication Flow
```mermaid
sequenceDiagram
    participant C as LoginPage
    participant A as Auth Endpoint (/api/v1/auth)
    participant DB as Users Collection

    C->>A: POST /login (email, password)
    A->>DB: Find user by email
    DB-->>A: User doc (hashed_password, is_active)
    A->>A: bcrypt verify_password()
    A-->>C: 200 OK (access_token, refresh_token)
    C->>A: GET /me (Bearer access_token)
    A->>A: decode_token() & verify active
    A-->>C: 200 OK (UserResponse)
```

### 21.9 Deployment Workflow
```mermaid
flowchart LR
    Code["GitHub Repository (main)"] --> BuildFE["Build React SPA (npm run build)"]
    Code --> BuildBE["Package FastAPI + Python 3.11+"]
    BuildFE --> Static["Static Host / Nginx"]
    BuildBE --> ASGI["Uvicorn ASGI Server"]
    ASGI --> Atlas[("MongoDB Atlas")]
    ASGI --> Vol["Persistent Volume (STORAGE_ROOT)"]
    Static -- "/api/v1 Proxy" --> ASGI
```

---

## 22. Hardware and Software Requirements

### 22.1 Software Requirements `[IMPLEMENTED]`

| Component | Requirement | Notes |
|-----------|-------------|-------|
| **Operating System** | Windows 10/11, Linux, or macOS | Verified on Windows 11 PowerShell 5.1 `[IMPLEMENTED]` |
| **Python Runtime** | Python 3.11+ (verified on Python 3.12 in `backend/venv`) | Required for FastAPI, Pandas, SciPy, Scikit-learn |
| **Node.js & npm** | Node.js 20 LTS or higher | Required for Vite 5 + React 18 + TypeScript 5 |
| **Database** | MongoDB 7.0+ / MongoDB Atlas (or built-in SQLite3 fallback) | `motor 3.4.0` + `pymongo 4.7.2` |
| **Web Browser** | Modern Chromium/Firefox/Edge browser | Required for Recharts SVG & Canvas 3D Globe |

### 22.2 Hardware Requirements `[RECOMMENDED]` / `[NOT PROVIDED]`

| Environment | CPU | RAM | Storage | Status |
|-------------|-----|-----|---------|--------|
| **Development Machine** | Dual-core 2.0 GHz+ | 8 GB RAM (16 GB recommended for large Pandas DataFrames) | 10 GB free disk space | `[RECOMMENDED]` |
| **Production Server** | `[NOT PROVIDED]` (Recommended: 2–4 vCPU) | `[NOT PROVIDED]` (Recommended: 4–8 GB RAM) | `[NOT PROVIDED]` (Recommended: 20+ GB SSD for `STORAGE_ROOT`) | `[NOT PROVIDED]` |

---

## 23. Complete Development and Implementation Methodology

DataGuard is structured using an **Iterative & Incremental Modular Engineering Methodology** combining:
1. **Contract-First Schema Design**: Defining Pydantic v2 schemas (`backend/app/schemas/`) and TypeScript interfaces (`frontend/src/types/index.ts`) before implementing endpoints and UI screens.
2. **Layered Backend Separation**: Isolating HTTP routing (`api/v1/`), business orchestration (`services/`), statistical computation (`analytics/`), and persistence (`repositories/`).
3. **Component-Driven UI Development**: Building reusable enterprise primitives (`components/enterprise/`, `components/ui/`, `components/charts/`) before assembling feature pages (`features/`).
4. **Incremental Verification**: Testing each phase independently (DB connectivity → Auth → Ingestion → Analytics → Cleaning → Reporting) before integrating downstream phases.

---

## 24. Phase-Wise Implementation Roadmap

### Phase 1 (`PH01`): Project Initialization & Environment Setup
- **Phase Number and Name**: `PH01` – Project Initialization & Environment Setup `[IMPLEMENTED]`
- **Priority**: **Critical** (Mandatory — must be completed first)
- **Objective**: Initialize repository structure, Python virtual environment, Node.js workspace, `.env` templates, and Git version control.
- **Detailed Tasks**:
  - `PH01-T01`: Initialize root workspace, `.gitignore`, and Git repository (`main` branch).
  - `PH01-T02`: Configure Python `venv` and install `backend/requirements.txt`.
  - `PH01-T03`: Configure Node.js project and install `frontend/package.json` dependencies.
  - `PH01-T04`: Create `backend/.env` and `frontend/.env` from `.env.example` templates.
- **Detailed Subtasks**:
  - `PH01-T01.1`: Create `backend/`, `frontend/`, and `documentation/` directories.
  - `PH01-T02.1`: Run `python -m venv venv` and `.\venv\Scripts\python.exe -m pip install -r requirements.txt`.
  - `PH01-T03.1`: Run `npm install` inside `frontend/`.
  - `PH01-T04.1`: Set `MONGODB_URI`, `MONGODB_DATABASE`, `JWT_SECRET_KEY`, `CORS_ORIGINS`, `STORAGE_ROOT`, and `VITE_API_URL`.
- **Technical Implementation Steps**: Configure `backend/app/core/config.py` (`BaseSettings`) and `frontend/vite.config.ts`.
- **Required Technologies**: Python 3.11+, Node.js 20+, Git, Pydantic Settings, Vite 5.
- **Modules Involved**: Root config, `backend/app/core/config.py`, `frontend/package.json`.
- **Dependencies**: None (starting phase).
- **Expected Output**: Cleanly booting FastAPI skeleton (`GET /health`) and Vite dev server (`http://localhost:5173`).
- **Testing Requirements**: Verify `.\venv\Scripts\python.exe -m uvicorn app.main:app` starts and `npm run build` compiles without TypeScript errors.
- **Completion Criteria**: Both servers start without missing-dependency errors.
- **Deliverables**: Configured `backend/`, `frontend/`, `.env` files, and `README.md`.

### Phase 2 (`PH02`): Core Database, Security & Authentication Architecture
- **Phase Number and Name**: `PH02` – Core Database, Security & Authentication Architecture `[IMPLEMENTED]`
- **Priority**: **Critical** (Mandatory)
- **Objective**: Establish MongoDB + SQLite fallback persistence, JWT authentication, bcrypt hashing, user seeding, and protected frontend routing.
- **Detailed Tasks**:
  - `PH02-T01`: Implement `database.py` (Motor client) and `sqlite_db.py` (automatic fallback).
  - `PH02-T02`: Implement `security.py` (`hash_password`, `verify_password`, JWT create/decode, `get_current_user`).
  - `PH02-T03`: Implement `UserRepository`, `AuthService`, and `/api/v1/auth/*` endpoints.
  - `PH02-T04`: Implement `apiClient` (`api.ts`), `authService.ts`, `ProtectedRoute`, and `LoginPage`.
  - `PH02-T05`: Implement `seed_users.py`, `clear_data.py`, and `reset_db_tool.py` CLI scripts.
- **Detailed Subtasks**:
  - `PH02-T01.1`: Implement `connect_db()` with 3-second ping timeout and `SQLiteDatabase` fallback.
  - `PH02-T02.1`: Enforce `type == "access"` and `is_active == True` in `get_current_user()`.
  - `PH02-T03.1`: Auto-seed default admin accounts on app startup in `main.py`.
  - `PH02-T04.1`: Add Axios Bearer token request interceptor and 401 auto-logout response interceptor.
- **Technical Implementation Steps**: Wire `lifespan()` in `main.py`, mount `auth_router` on `api_router`, and wrap `AppLayout` in `ProtectedRoute`.
- **Required Technologies**: Motor, PyMongo, `sqlite3`, `python-jose`, `passlib[bcrypt]`, Axios, React Hook Form, Zod.
- **Modules Involved**: `core/`, `repositories/user_repo.py`, `services/auth_service.py`, `api/v1/endpoints/auth.py`, `features/auth/`.
- **Dependencies**: `PH01`.
- **Expected Output**: Working login, registration, token refresh, `/me`, and protected SPA routes.
- **Testing Requirements**: Test valid/invalid login (200 vs 401), token expiry/refresh, and protected route redirect to `/login`.
- **Completion Criteria**: Authenticated user session persists across page reloads and unauthorized requests return 401.
- **Deliverables**: Auth API, JWT security layer, Login UI, and DB CLI utilities.

### Phase 3 (`PH03`): Dataset Ingestion, Storage & Versioning
- **Phase Number and Name**: `PH03` – Dataset Ingestion, Storage & Versioning `[IMPLEMENTED]`
- **Priority**: **Critical** (Mandatory)
- **Objective**: Enable multi-format dataset uploads, size/row/column guardrails, SHA-256 storage, preview, and version tracking.
- **Detailed Tasks**:
  - `PH03-T01`: Implement `DatasetRepository` (`datasets` & `dataset_versions`).
  - `PH03-T02`: Implement `DatasetService` (validation, SHA-256, `STORAGE_ROOT` persistence, preview, soft-delete).
  - `PH03-T03`: Implement `/api/v1/datasets/*` endpoints and `/datasets/{id}/versions`.
  - `PH03-T04`: Build `ActiveDatasetContext`, `UploadPage`, `DatasetLibraryPage`, `DatasetManagementPage`, and `DatasetVersionsPage`.
- **Detailed Subtasks**:
  - `PH03-T01.1`: Implement `list_by_workspace`, `create_dataset`, `create_version`, `soft_delete`.
  - `PH03-T02.1`: Enforce `MAX_UPLOAD_MB`, `MAX_ROWS`, `MAX_COLUMNS`, and allowed extensions.
  - `PH03-T04.1`: Build 2-step upload UI with drag-and-drop and schema preview table.
- **Technical Implementation Steps**: Parse uploaded files via Pandas (`read_csv`, `read_excel`, `read_json`, `read_parquet`), store raw bytes with hex key, and return `DatasetPreview`.
- **Required Technologies**: FastAPI `UploadFile`, Pandas, OpenPyXL, hashlib, TanStack React Query.
- **Modules Involved**: `repositories/dataset_repo.py`, `services/dataset_service.py`, `api/v1/endpoints/datasets.py`, `features/datasets/`.
- **Dependencies**: `PH02`.
- **Expected Output**: Users can upload datasets, preview rows/columns, view versions, and soft-delete datasets.
- **Testing Requirements**: Test valid CSV/XLSX upload (201), oversized file (413), unsupported extension (400/422), and soft delete (204).
- **Completion Criteria**: Uploaded files appear in `DatasetLibraryPage` and `ActiveDatasetContext` selector.
- **Deliverables**: Dataset ingestion API, storage layer, and Dataset Management UI.

### Phase 4 (`PH04`): Statistical Profiling, Quality Inspection & Outlier Engine
- **Phase Number and Name**: `PH04` – Statistical Profiling, Quality Inspection & Outlier Engine `[IMPLEMENTED]`
- **Priority**: **Critical** (Mandatory)
- **Objective**: Implement automated column profiling, quality issue detection, weighted scoring, and statistical outlier analysis.
- **Detailed Tasks**:
  - `PH04-T01`: Implement `AnalysisRepository` (`analysis_jobs`, `profiling_results`, `quality_issues`, `quality_scores`).
  - `PH04-T02`: Implement `DatasetProfiler` / `start_profiling` (`scipy.stats.skew`, `kurtosis`, `np.histogram`).
  - `PH04-T03`: Implement quality check engine (missing values, duplicates, constant & mixed-type columns) and `_compute_quality_score`.
  - `PH04-T04`: Implement outlier analysis (`iqr`, `zscore`, `modified_zscore`).
  - `PH04-T05`: Expose profiling, quality, and outlier endpoints in `api/v1/endpoints/jobs.py`.
  - `PH04-T06`: Build `ProfilerPage`, `QualityInspectionPage`, `QualityScorePage`, and `OutlierPage` with Recharts.
- **Detailed Subtasks**:
  - `PH04-T02.1`: Compute numeric quantiles, string lengths, and top-10 categorical frequencies.
  - `PH04-T03.1`: Assign issue severities (`critical`, `high`, `medium`, `low`, `info`) and A–F grade.
  - `PH04-T06.1`: Render `DistributionChart`, `QualityScoreGauge`, and `ScatterChart` with upper-bound `ReferenceLine`.
- **Technical Implementation Steps**: Store job state (`pending` → `running` → `completed`/`failed`) in `analysis_jobs` and persist results in dedicated collections.
- **Required Technologies**: Pandas, NumPy, SciPy, Recharts, TanStack React Query.
- **Modules Involved**: `analytics/`, `services/analysis_service.py`, `repositories/analysis_repo.py`, `features/profiling/`, `features/quality/`, `features/outliers/`.
- **Dependencies**: `PH03`.
- **Expected Output**: Complete column profiles, issue lists, 0–100 quality scores, and outlier scatter plots.
- **Testing Requirements**: Verify profiling metrics, quality score bounds (0–100), and outlier detection on fixture datasets.
- **Completion Criteria**: All three inspection pipelines run end-to-end from UI and persist results in DB.
- **Deliverables**: Analytics engines, Jobs/Analysis APIs, and Inspection Dashboards.

### Phase 5 (`PH05`): Data Cleaning Studio & Version Commit
- **Phase Number and Name**: `PH05` – Data Cleaning Studio & Version Commit `[IMPLEMENTED]`
- **Priority**: **High** (Mandatory)
- **Objective**: Provide non-destructive cleaning pipeline preview and versioned commit for 11 transformation types.
- **Detailed Tasks**:
  - `PH05-T01`: Implement `CleaningService.preview_cleaning` and `commit_cleaning`.
  - `PH05-T02`: Implement all 11 `CleaningOperationType` transformations (including `MinMaxScaler` and `StandardScaler`).
  - `PH05-T03`: Expose `/datasets/{id}/clean/preview` and `/datasets/{id}/clean/commit`.
  - `PH05-T04`: Build `CleaningStudioPage` with operation builder, diff preview modal, and commit flow.
- **Detailed Subtasks**:
  - `PH05-T01.1`: Compute `rows_before`, `rows_after`, `column_diffs`, and `preview_rows`.
  - `PH05-T02.1`: Write cleaned DataFrame to `STORAGE_ROOT` and increment `version_number` in `dataset_versions`.
- **Technical Implementation Steps**: Apply operations sequentially on a cloned DataFrame; update `datasets.current_version` on commit.
- **Required Technologies**: Pandas, Scikit-learn (`MinMaxScaler`, `StandardScaler`), React Query mutations.
- **Modules Involved**: `services/cleaning_service.py`, `schemas/cleaning.py`, `features/cleaning/CleaningStudioPage.tsx`.
- **Dependencies**: `PH03`, `PH04`.
- **Expected Output**: Interactive cleaning diff preview and immutable cleaned dataset versions.
- **Testing Requirements**: Verify row/null counts change as expected on preview and new version is created on commit.
- **Completion Criteria**: Committed cleaned version can be re-profiled to show improved quality score.
- **Deliverables**: Cleaning API and Cleaning Studio UI.

### Phase 6 (`PH06`): Report Generation & Export Engine
- **Phase Number and Name**: `PH06` – Report Generation & Export Engine `[IMPLEMENTED]` (Backend) / `[FRONTEND-PROTOTYPE]` (UI wiring)
- **Priority**: **High** (Mandatory)
- **Objective**: Generate, persist, stream-download, and manage PDF, Excel (`.xlsx`), and CSV quality reports.
- **Detailed Tasks**:
  - `PH06-T01`: Implement `ReportService` with ReportLab (PDF), XlsxWriter (XLSX), and CSV builders.
  - `PH06-T02`: Expose `/api/v1/reports` CRUD and `/download` `StreamingResponse`.
  - `PH06-T03`: Wire `ReportsPage.tsx` directly to `reportService.ts` (`[RECOMMENDED]` upgrade from local state).
- **Detailed Subtasks**:
  - `PH06-T01.1`: Store generated artifacts under `STORAGE_ROOT/reports/` and update status (`generating` → `ready`/`failed`).
  - `PH06-T02.1`: Set `Content-Disposition` headers for browser file downloads.
- **Technical Implementation Steps**: Aggregate dataset metadata, profiling, issues, and quality score into formatted report sections.
- **Required Technologies**: ReportLab, XlsxWriter, OpenPyXL, `csv`, Axios `blob` download.
- **Modules Involved**: `services/report_service.py`, `api/v1/endpoints/reports.py`, `services/reportService.ts`, `features/reports/ReportsPage.tsx`.
- **Dependencies**: `PH04`.
- **Expected Output**: Downloadable PDF, Excel, and CSV reports stored on disk and tracked in `reports` collection.
- **Testing Requirements**: Test `POST /api/v1/reports` (201) and `GET /download` for all 3 formats.
- **Completion Criteria**: Generated PDF/XLSX/CSV files open cleanly without corruption.
- **Deliverables**: Report generation backend and connected Reports UI.

### Phase 7 (`PH07`): Admin Governance, RBAC, Validation Rules & Async Workers
- **Phase Number and Name**: `PH07` – Admin Governance, RBAC, Validation Rules & Async Workers `[RECOMMENDED]`
- **Priority**: **Medium** (Optional / Advanced for MVP; Mandatory for Enterprise Production)
- **Objective**: Wire remaining `[FRONTEND-PROTOTYPE]` screens to live APIs, enforce RBAC, unify `analytics/` and `services/`, and add background job workers.
- **Detailed Tasks**:
  - `PH07-T01`: Enforce role-based permissions (`admin`, `analyst`, `viewer`) in `core/security.py`.
  - `PH07-T02`: Persist `validation_rules`, `audit_logs`, and admin user/system endpoints.
  - `PH07-T03`: Wire `MissingValuesPage`, `DuplicatesPage`, `ConsistencyPage`, `ValidationRulesPage`, `AnalysisHistoryPage`, `UserManagementPage`, and `SystemConfigPage` to live APIs.
  - `PH07-T04`: Implement `backend/app/workers/` (`BackgroundTasks` or Celery/RQ) for non-blocking large dataset jobs.
  - `PH07-T05`: Refactor `analysis_service.py` and `cleaning_service.py` to delegate to `app/analytics/` classes (eliminating duplication).
- **Detailed Subtasks**:
  - `PH07-T01.1`: Add `require_roles([...])` FastAPI dependency.
  - `PH07-T04.1`: Return `202 Accepted` immediately and poll `GET /api/v1/jobs/{job_id}` from `useJobStatus`.
- **Technical Implementation Steps**: Create `workers/` runner, add `/api/v1/admin/*` and `/api/v1/validation-rules/*` routers.
- **Required Technologies**: FastAPI `BackgroundTasks` / Celery + Redis (`[RECOMMENDED]`), MongoDB.
- **Modules Involved**: `core/security.py`, `workers/`, `features/admin/`, `features/quality/`.
- **Dependencies**: `PH02`–`PH06`.
- **Expected Output**: Full-stack persistence across all 24 frontend routes with RBAC and async execution.
- **Testing Requirements**: Role-permission matrix tests (403 for unauthorized viewer actions) and async job polling tests.
- **Completion Criteria**: Zero mock-only data dependencies in production mode.
- **Deliverables**: RBAC layer, Validation Rules API, Admin APIs, and Worker queue.

### Phase 8 (`PH08`): Testing, Optimization & Production Deployment
- **Phase Number and Name**: `PH08` – Testing, Optimization & Production Deployment `[IMPLEMENTED]` (partial) / `[RECOMMENDED]`
- **Priority**: **High** (Mandatory before final release)
- **Objective**: Expand automated test coverage, harden security/performance, containerize with Docker, and deploy to production.
- **Detailed Tasks**:
  - `PH08-T01`: Restore `fixtures/test_dataset.csv` and update `test_analytics.py` to import `app.analytics` directly.
  - `PH08-T02`: Add FastAPI `TestClient` / `HTTPX` integration tests for auth, datasets, jobs, cleaning, and reports.
  - `PH08-T03`: Add frontend component/E2E tests and run `tsc` + `vite build`.
  - `PH08-T04`: Security audit (remove hardcoded URI from `reset_db_tool.py`, rotate `JWT_SECRET_KEY`, restrict `CORS_ORIGINS`).
  - `PH08-T05`: Create `Dockerfile`s and `docker-compose.yml` for production deployment (`[RECOMMENDED]`).
- **Detailed Subtasks**:
  - `PH08-T02.1`: Run `pytest` with coverage (`pytest --cov=app`).
  - `PH08-T03.1`: Run `npm run build` in `frontend/` and verify zero TypeScript/bundle errors.
- **Technical Implementation Steps**: Configure multi-stage Docker builds, Nginx reverse proxy for `/api/v1`, and persistent volume for `STORAGE_ROOT`.
- **Required Technologies**: Pytest, Pytest-Asyncio, HTTPX, Docker, Nginx (`[RECOMMENDED]`).
- **Modules Involved**: `backend/app/tests/`, `frontend/`, deployment configs.
- **Dependencies**: `PH01`–`PH07`.
- **Expected Output**: Passing test suite, clean production build, and deployable containers.
- **Testing Requirements**: 100% pass on unit, API integration, and build checks before go-live.
- **Completion Criteria**: Production health check (`GET /health`) returns 200 and full user workflow passes in staging.
- **Deliverables**: Test suite, Docker configuration, and production deployment.

---

## 25. Detailed Task and Subtask Breakdown

| Task ID | Phase | Task Name | Priority | Mandatory? | Status |
|---------|-------|-----------|----------|------------|--------|
| `PH01-T01` | `PH01` | Initialize Git repo & workspace folders | Critical | Yes | `[IMPLEMENTED]` |
| `PH01-T02` | `PH01` | Setup Python `venv` & install `requirements.txt` | Critical | Yes | `[IMPLEMENTED]` |
| `PH01-T03` | `PH01` | Install frontend npm packages | Critical | Yes | `[IMPLEMENTED]` |
| `PH01-T04` | `PH01` | Configure `.env` files | Critical | Yes | `[IMPLEMENTED]` |
| `PH02-T01` | `PH02` | MongoDB Motor + SQLite fallback DB layer | Critical | Yes | `[IMPLEMENTED]` |
| `PH02-T02` | `PH02` | JWT + bcrypt security module | Critical | Yes | `[IMPLEMENTED]` |
| `PH02-T03` | `PH02` | Auth API & `AuthService` | Critical | Yes | `[IMPLEMENTED]` |
| `PH02-T04` | `PH02` | Frontend `apiClient` & `LoginPage` | Critical | Yes | `[IMPLEMENTED]` |
| `PH02-T05` | `PH02` | DB CLI scripts (`seed_users`, `clear_data`, `reset_db_tool`) | High | Yes | `[IMPLEMENTED]` |
| `PH03-T01` | `PH03` | `DatasetRepository` (datasets & versions) | Critical | Yes | `[IMPLEMENTED]` |
| `PH03-T02` | `PH03` | `DatasetService` (upload, guardrails, SHA-256, preview) | Critical | Yes | `[IMPLEMENTED]` |
| `PH03-T03` | `PH03` | Datasets API router | Critical | Yes | `[IMPLEMENTED]` |
| `PH03-T04` | `PH03` | `ActiveDatasetContext` & Dataset UI pages | Critical | Yes | `[IMPLEMENTED]` |
| `PH04-T01` | `PH04` | `AnalysisRepository` | Critical | Yes | `[IMPLEMENTED]` |
| `PH04-T02` | `PH04` | Column Profiling Engine | Critical | Yes | `[IMPLEMENTED]` |
| `PH04-T03` | `PH04` | Quality Checks & Weighted Scorer | Critical | Yes | `[IMPLEMENTED]` |
| `PH04-T04` | `PH04` | Outlier Engine (IQR, Z-score, MAD) | High | Yes | `[IMPLEMENTED]` |
| `PH04-T05` | `PH04` | Jobs & Analysis API endpoints | Critical | Yes | `[IMPLEMENTED]` |
| `PH04-T06` | `PH04` | Profiler, Quality, Score & Outlier UI | Critical | Yes | `[IMPLEMENTED]` |
| `PH05-T01` | `PH05` | Cleaning Preview logic | High | Yes | `[IMPLEMENTED]` |
| `PH05-T02` | `PH05` | Cleaning Commit & Versioning (11 ops) | High | Yes | `[IMPLEMENTED]` |
| `PH05-T03` | `PH05` | Cleaning API endpoints | High | Yes | `[IMPLEMENTED]` |
| `PH05-T04` | `PH05` | `CleaningStudioPage` UI | High | Yes | `[IMPLEMENTED]` |
| `PH06-T01` | `PH06` | PDF/XLSX/CSV Report Builders | High | Yes | `[IMPLEMENTED]` |
| `PH06-T02` | `PH06` | Reports API & Streaming Download | High | Yes | `[IMPLEMENTED]` |
| `PH06-T03` | `PH06` | Wire `ReportsPage` to `reportService` | High | Yes | `[RECOMMENDED]` |
| `PH07-T01` | `PH07` | RBAC Enforcement (`admin`/`analyst`/`viewer`) | Medium | Optional (MVP) | `[RECOMMENDED]` |
| `PH07-T02` | `PH07` | Persistent Validation Rules & Admin APIs | Medium | Optional (MVP) | `[RECOMMENDED]` |
| `PH07-T03` | `PH07` | Wire remaining `[FRONTEND-PROTOTYPE]` pages | Medium | Optional (MVP) | `[RECOMMENDED]` |
| `PH07-T04` | `PH07` | Async Background Workers (`workers/`) | Medium | Optional (MVP) | `[RECOMMENDED]` |
| `PH07-T05` | `PH07` | Consolidate `services/` with `analytics/` | Low | Optional | `[RECOMMENDED]` |
| `PH08-T01` | `PH08` | Restore fixtures & align `test_analytics.py` | High | Yes | `[RECOMMENDED]` |
| `PH08-T02` | `PH08` | API Integration Tests (`pytest` + `httpx`) | High | Yes | `[RECOMMENDED]` |
| `PH08-T03` | `PH08` | Frontend TypeScript & Vite build verification | High | Yes | `[RECOMMENDED]` |
| `PH08-T04` | `PH08` | Security Hardening & Secret Cleanup | Critical | Yes | `[RECOMMENDED]` |
| `PH08-T05` | `PH08` | Dockerization & Production Deployment | Medium | Optional (Demo) | `[RECOMMENDED]` |

---

## 26. Task Priority and Dependency Management

1. **What Must Be Completed First**: `PH01` (Environment & `.env`) and `PH02` (Database + Auth) are strict prerequisites for every other phase.
2. **Sequential Dependencies**:
   - `PH03` (Dataset Ingestion) depends on `PH02` (authenticated `owner_id` and DB connection).
   - `PH04` (Profiling, Quality, Outliers) depends on `PH03` (uploaded file in `STORAGE_ROOT` and `dataset_versions`).
   - `PH05` (Cleaning) and `PH06` (Reports) depend on `PH03` and `PH04`.
   - `PH08` (Testing & Deployment) depends on `PH01`–`PH06` (and `PH07` if enterprise features are included).
3. **Parallelizable Modules**:
   - Inside `PH01`: `PH01-T02` (Backend setup) and `PH01-T03` (Frontend setup) run in parallel.
   - Inside `PH04`: `PH04-T02` (Profiler), `PH04-T03` (Quality Checks), and `PH04-T04` (Outliers) can be developed in parallel once `PH03` is complete.
   - `PH05` (Cleaning) and `PH06` (Reports) can be developed in parallel after `PH04`.
   - Frontend UI pages (`components/enterprise/`, `charts/`) can be developed in parallel with backend endpoints using TypeScript interfaces.
4. **Mandatory vs. Optional/Advanced**:
   - **Mandatory (Core MVP)**: `PH01`–`PH06` and `PH08-T01`–`PH08-T04`.
   - **Optional / Advanced**: `PH07` (RBAC, Validation Rules DB persistence, async Celery/RQ workers, service-analytics consolidation) and `PH08-T05` (Docker/Cloud deployment if running as a local academic demo).
5. **Phase-Gate Testing Rules**:
   - Do not start `PH03` until `POST /api/v1/auth/login` and `GET /api/v1/auth/me` pass.
   - Do not start `PH04` until `POST /api/v1/datasets/upload` and `GET /api/v1/datasets/{id}/preview` pass.
   - Do not start `PH05`/`PH06` until profiling, quality checks, and quality score persist accurately.

---

## 27. Testing Strategy and Module-Wise Test Cases

### 27.1 Current Testing State `[IMPLEMENTED]`
- `backend/app/tests/test_analytics.py` contains unit/integration test classes (`TestMissingValueAnalyzer`, `TestDuplicateDetector`, `TestRangeValidator`, `TestCategoryChecker`, `TestOutlierDetector`, `TestQualityScorer`, `TestDatasetEngine`, `TestIntegration`), currently using local test classes and skipping if `fixtures/test_dataset.csv` is absent.

### 27.2 Module-Wise Test Cases

| Test ID | Module | Scenario | Expected Result | Status |
|---------|--------|----------|-----------------|--------|
| `TC-AUTH-01` | Auth | `POST /api/v1/auth/login` with valid seeded credentials | `200 OK` + `access_token` & `refresh_token` | `[RECOMMENDED]` |
| `TC-AUTH-02` | Auth | `GET /api/v1/datasets` without Bearer token | `401 Unauthorized` | `[RECOMMENDED]` |
| `TC-DS-01` | Datasets | Upload valid `.csv` within limits | `201 Created`, Version `1` created, SHA-256 stored | `[RECOMMENDED]` |
| `TC-DS-02` | Datasets | Upload file > `MAX_UPLOAD_MB` | `413 Payload Too Large` | `[RECOMMENDED]` |
| `TC-PROF-01` | Profiling | `POST /datasets/{id}/profile` & `GET /profile` | Returns numeric stats, quantiles, 20-bin histogram | `[RECOMMENDED]` |
| `TC-QUAL-01` | Quality | Dataset with nulls & duplicate rows | Detects missing/duplicate issues; score `< 100` | `[RECOMMENDED]` |
| `TC-OUT-01` | Outliers | Numeric column with extreme value (`IQR`) | Flags outlier row & upper/lower bounds | `[RECOMMENDED]` |
| `TC-CLN-01` | Cleaning | `drop_duplicates` + `fill_missing` preview & commit | Preview shows row/null delta; commit creates Version `2` | `[RECOMMENDED]` |
| `TC-REP-01` | Reports | Create & download `pdf`, `xlsx`, `csv` reports | `201 Created` + non-empty `StreamingResponse` | `[RECOMMENDED]` |

---

## 28. Error Handling and Validation Strategy

1. **Backend Global Exception Handlers (`backend/app/main.py`) `[IMPLEMENTED]`**:
   - `RequestValidationError` → HTTP `422` with structured field error details.
   - `HTTPException` → Standardized JSON error payload preserving status code (`400`, `401`, `403`, `404`, `409`, `413`, `422`).
   - Unhandled `Exception` → Logged server-side and returns HTTP `500` without leaking stack traces in production.
2. **Job Error Isolation (`AnalysisService`) `[IMPLEMENTED]`**:
   - Exceptions inside profiling, quality checks, or outlier runs catch the error, update `analysis_jobs.status = "failed"`, and store `error_message`.
3. **Frontend Validation & Interceptors `[IMPLEMENTED]`**:
   - `LoginPage` uses **Zod** + `react-hook-form` for client-side email/password validation.
   - `UploadPage` validates file extension and size client-side before upload.
   - `api.ts` intercepts `401` responses globally to clear stale tokens and redirect to `/login`.

---

## 29. Performance and Security Optimization

### 29.1 Performance `[IMPLEMENTED]` & `[RECOMMENDED]`
- **Vectorized Analytics `[IMPLEMENTED]`**: Uses NumPy/Pandas/SciPy vectorized operations instead of Python row loops.
- **Query Caching `[IMPLEMENTED]`**: TanStack Query caches responses for 2 minutes (`staleTime: 120000`) and disables aggressive window-focus refetching.
- **Guardrails `[IMPLEMENTED]`**: `MAX_UPLOAD_MB=50`, `MAX_ROWS=500000`, `MAX_COLUMNS=500` prevent memory exhaustion.
- **Async Workers `[RECOMMENDED]`**: Move heavy jobs to `workers/` so HTTP threads remain non-blocking under concurrent load.

### 29.2 Security `[IMPLEMENTED]` & `[RECOMMENDED]`
- **Implemented**: `bcrypt` password hashing, `HS256` JWT expiration, `is_active` enforcement, `CORSMiddleware` origin allowlist, randomized hex upload filenames.
- **Recommended**: Enforce RBAC roles (`admin`, `analyst`, `viewer`), remove hardcoded MongoDB URI from `reset_db_tool.py` (use `.env` like `clear_data.py`), and enforce HTTPS + secure headers in reverse proxy.

---

## 30. Deployment and Production Configuration

### 30.1 Local / Development Run Commands `[IMPLEMENTED]`
- **Backend** (from `backend/`):
  ```powershell
  .\venv\Scripts\python.exe -m pip install -r requirements.txt
  .\venv\Scripts\python.exe seed_users.py
  .\venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
  ```
- **Frontend** (from `frontend/`):
  ```powershell
  npm install
  npm run dev
  ```
- **Data Clear Utility** (from `backend/`):
  ```powershell
  .\venv\Scripts\python.exe clear_data.py --dry-run
  .\venv\Scripts\python.exe clear_data.py --include-users --yes
  ```

### 30.2 Production Configuration Checklist `[RECOMMENDED]`
1. Set `DEBUG=False`, strong random `JWT_SECRET_KEY`, production `MONGODB_URI`, and exact frontend domain in `CORS_ORIGINS`.
2. Build frontend static bundle (`npm run build` → `frontend/dist/`) and serve via Nginx/Vercel/CDN.
3. Run Uvicorn behind Gunicorn/process supervisor with multiple workers (`--workers 4`) and mount persistent storage for `STORAGE_ROOT`.

---

## 31. Expected Results and Outputs

1. **Authenticated Workspace**: Secure login leading to an interactive dashboard displaying dataset KPIs and active dataset selection.
2. **Statistical Profile Output**: Per-column data types, null counts/percentages, unique counts, quantiles, skewness, kurtosis, and 20-bin histogram charts.
3. **Quality Score & Issue Ledger**: Weighted 0–100 Quality Score, A–F grade, 4-dimension breakdown, and severity-ranked quality issues.
4. **Outlier Visualization**: Interactive scatter plot with statistical threshold line and list of flagged outlier records.
5. **Cleaned Dataset Versions**: Previewed row/column diffs and immutable `v2`, `v3` dataset files stored with SHA-256 checksums.
6. **Exported Reports**: Formatted PDF, multi-sheet Excel (`.xlsx`), and CSV quality reports ready for download.

---

## 32. Project Limitations

1. **Synchronous Job Execution `[IMPLEMENTED]`**: Analysis and report jobs currently run inside async request handlers rather than a distributed worker queue (`workers/`), which can cause timeouts on very large files.
2. **Prototype-Only Frontend Screens `[FRONTEND-PROTOTYPE]`**: Several secondary pages (`ValidationRulesPage`, `MissingValuesPage`, `DuplicatesPage`, `ConsistencyPage`, `StatisticalAnalysisPage`, `VisualizationStudioPage`, `UserManagementPage`, `SystemConfigPage`, and `ReportsPage` UI) currently use local/mock state instead of live backend persistence.
3. **No Endpoint-Level RBAC `[IMPLEMENTED]`**: Authenticated users share endpoint access regardless of `"admin"` vs `"viewer"` role.
4. **Code Duplication Between `analytics/` and `services/` `[IMPLEMENTED]`**: Analytics logic is duplicated in `services/` rather than calling `app/analytics/` directly.
5. **Limited Automated Test Coverage `[IMPLEMENTED]`**: No API integration tests exist yet, and `test_analytics.py` requires external fixtures not currently in the repo.

---

## 33. Future Enhancements

1. **Distributed Async Task Queue (`Celery` / `Redis`)**: Offload profiling, cleaning, and report generation for datasets >1M rows.
2. **Full Backend Integration for Prototype Modules**: Persist custom `validation_rules`, `audit_logs`, and admin user management in MongoDB.
3. **Granular RBAC Enforcement**: Enforce `admin`, `analyst`, and `viewer` permissions across all API routes.
4. **ML-Based Anomaly Detection**: Integrate `IsolationForest` / `LocalOutlierFactor` from `scikit-learn` for multivariate outlier detection.
5. **Scheduled & Webhook Quality Gates**: Trigger automated inspections on cloud storage (S3/GCS) or CI/CD data pipelines.

---

## 34. Conclusion and References

### 34.1 Conclusion
**DataGuard** successfully demonstrates an end-to-end, modular architecture for automated dataset quality inspection, statistical profiling, anomaly detection, interactive cleaning, and reporting. By combining **FastAPI**, **Pandas/SciPy/Scikit-learn**, **MongoDB (with SQLite fallback)**, and **React 18 + TypeScript + Recharts**, the platform replaces error-prone manual data inspection with a repeatable, auditable, and user-friendly quality reliability workflow.

### 34.2 References
1. FastAPI Documentation – https://fastapi.tiangolo.com/
2. React Documentation – https://react.dev/
3. Pandas Documentation – https://pandas.pydata.org/docs/
4. SciPy Statistical Functions (`scipy.stats`) – https://docs.scipy.org/doc/scipy/reference/stats.html
5. Scikit-learn Preprocessing (`MinMaxScaler`, `StandardScaler`) – https://scikit-learn.org/stable/modules/preprocessing.html
6. MongoDB Motor Async Driver – https://motor.readthedocs.io/
7. Recharts Library – https://recharts.org/
8. ReportLab PDF Generation – https://www.reportlab.com/docs/reportlab-userguide.pdf

---

## 35. Final Year Academic Project Report

### 35.1 Academic Metadata
| Field | Value |
|-------|-------|
| **Project Title** | DataGuard – Automated Dataset Quality Inspection & Reliability |
| **Institution / University** | `[NOT PROVIDED]` |
| **Department** | `[NOT PROVIDED]` |
| **Degree / Program** | `[NOT PROVIDED]` |
| **Academic Year** | `[NOT PROVIDED]` |
| **Student Name(s) & Roll Number(s)** | `[NOT PROVIDED]` |
| **Project Guide / Mentor** | `[NOT PROVIDED]` |

### 35.2 Academic Abstract
Data quality is a critical determinant of reliability in modern data analytics and machine learning systems. **DataGuard** is an automated web-based platform designed to inspect, profile, score, clean, and report on tabular datasets (`CSV`, `Excel`, `JSON`, `Parquet`). Built using a FastAPI backend, Pandas/SciPy/Scikit-learn analytical engines, MongoDB with automatic SQLite fallback, and a React + TypeScript dashboard, DataGuard automates missing-value analysis, duplicate detection, IQR/Z-score/Modified Z-score outlier identification, and weighted 0–100 quality scoring. Furthermore, its non-destructive Cleaning Studio enables preview-before-commit transformations across 11 operations with full dataset versioning and downloadable PDF, Excel, and CSV audit reports.

### 35.3 Viva-Voce & Academic Summary Checklist
- [x] Problem statement and gap analysis over manual inspection scripts documented.
- [x] Complete system architecture, ER model, data dictionary, and 9 Mermaid diagrams included.
- [x] Implemented modules vs. frontend prototypes and recommended enhancements transparently separated.
- [x] Priority-based 8-phase roadmap (`PH01`–`PH08`) with task IDs, dependencies, and test cases provided.
