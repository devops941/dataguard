# DataGuard – Automated Dataset Quality Inspection & Reliability

DataGuard is an intelligent platform for automated dataset quality assessment and anomaly detection. It inspects datasets for missing values, duplicates, outliers, schema violations, and category inconsistencies, providing detailed quality reports and actionable insights.

## Tech Stack

| Component | Technology | Version |
|-----------|-----------|---------|
| **Frontend** | React.js | 18.x |
| **Frontend Build** | Vite | 5.x |
| **Backend** | FastAPI | 0.100+ |
| **Backend Server** | Uvicorn | 0.23+ |
| **Database** | MongoDB Atlas / MongoDB Local | 7.0+ |
| **Authentication** | JWT | - |
| **Analytics** | NumPy, Pandas | Latest |

## Prerequisites

- **Node.js**: 20 LTS or higher
- **Python**: 3.11 or higher
- **pip**: Python package manager
- **MongoDB Atlas** or local MongoDB instance

## How to Run the Application

### 1. Backend Setup

1. Open a terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```

2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows (PowerShell):
   .\venv\Scripts\Activate.ps1
   # Or Windows (cmd):
   .\venv\Scripts\activate.bat
   ```

3. Install required dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Environment variables are already configured in `backend/.env` (configured with your MongoDB Atlas URI).

5. Start the backend server:
   ```bash
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
   - API server runs at: `http://localhost:8000`
   - Interactive Swagger API docs: `http://localhost:8000/docs`

---

### 2. Frontend Setup

1. Open a new terminal and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Environment variable `VITE_API_URL` is set in `frontend/.env`.

4. Start the frontend development server:
   ```bash
   npm run dev
   ```
   - Frontend runs at: `http://localhost:5173`

## Default Admin Credentials (First Run)

Upon first deployment, the system initializes with:
- **Username**: `admin@dataguard.local`
- **Password**: `ChangeMeOnFirstLogin!`

**Important**: Change these credentials immediately after first login in the admin panel.

## Project Structure

```
DataGuard/
├── frontend/                      # React.js frontend application
│   ├── src/
│   │   ├── components/            # Reusable UI components
│   │   ├── pages/                 # Page components
│   │   ├── services/              # API client services
│   │   ├── stores/                # State management (Zustand/Redux)
│   │   ├── styles/                # Global and component styles
│   │   └── App.jsx
│   ├── public/                    # Static assets
│   ├── package.json
│   ├── vite.config.ts
│   ├── .env
│   └── index.html
├── backend/                       # FastAPI backend application
│   ├── app/
│   │   ├── main.py                # Application entry point
│   │   ├── core/                  # Configuration & DB connection
│   │   ├── models/                # Pydantic data models
│   │   ├── api/                   # API endpoint definitions
│   │   ├── services/              # Business logic layer
│   │   ├── schemas/               # Request/response schemas
│   │   └── tests/                 # Unit and integration tests
│   ├── requirements.txt           # Python dependencies
│   └── .env                       # Backend environment config
├── fixtures/                      # Test data and fixtures
│   ├── test_dataset.csv           # Sample CSV for testing
│   └── test_dataset_expected.json # Expected analysis results
├── .env                           # Root environment config
├── .gitignore                     # Git ignore rules
└── README.md                      # This file

```

## MVP Features

- **Dataset Upload & Parsing**: Support for CSV, JSON, and Excel formats
- **Missing Value Detection**: Identify and quantify null/empty values per column
- **Duplicate Detection**: Find exact and near-duplicate rows
- **Outlier Detection**: IQR, Z-score, and statistical methods
- **Range Validation**: Enforce min/max value constraints
- **Category Consistency**: Detect whitespace, case, and spelling variants
- **Quality Scoring**: Overall dataset quality percentage (0-100)
- **Report Generation**: Downloadable PDF/JSON quality reports
- **Admin Dashboard**: Dataset management and configuration
- **User Authentication**: JWT-based access control

## API Documentation

Interactive API documentation is automatically generated and available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

Key endpoints:
- `POST /api/datasets/upload` - Upload a new dataset
- `GET /api/datasets/{id}` - Retrieve dataset details
- `POST /api/analyze/{id}` - Trigger quality analysis
- `GET /api/results/{id}` - Get analysis results
- `GET /api/reports/{id}` - Download quality report

## 10-Week Development Roadmap

### Week 1-2: Foundation & Infrastructure
- Project setup, CI/CD pipeline, database schema design
- Authentication system implementation

### Week 3-4: Core Analytics Engine
- Implement missing value, duplicate, and outlier detectors
- Build quality scoring algorithm

### Week 5-6: Backend API & Integration
- FastAPI endpoint development
- Database integration and optimization
- API error handling and validation

### Week 7-8: Frontend Development
- Dashboard UI components
- Dataset upload interface
- Real-time analysis results display

### Week 9: Testing & Optimization
- Unit and integration tests
- Performance tuning
- Security hardening

### Week 10: Deployment & Documentation
- Docker containerization
- Deployment guides
- API and user documentation
- Beta launch preparation

## Development Commands

```bash
# Backend testing
cd backend
pytest

# Backend with coverage
pytest --cov=app tests/

# Frontend testing
cd frontend
npm test

# Format code
cd backend && black . && flake8 .
cd frontend && npm run lint

# Build for production
cd frontend && npm run build
cd backend && pip install -r requirements.txt
```

## Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running: `docker ps | grep mongo`
- Check connection string in `.env`
- Verify network: `docker network ls | grep dataguard`

### API Port Already in Use
- Find process: `lsof -i :8000` (macOS/Linux) or `netstat -ano | findstr :8000` (Windows)
- Kill process and retry

### Frontend Build Errors
- Clear node_modules: `rm -rf node_modules && npm install`
- Clear cache: `npm cache clean --force`

## License

MIT License - See LICENSE file for details

---

**Version**: 1.0.0-alpha  
**Last Updated**: November 2026  
**Maintainer**: DataGuard Team





# 1. Navigate to the backend directory
cd backend

# 2. Activate the existing Python virtual environment
# On Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Or in Command Prompt (CMD):
.\venv\Scripts\activate.bat

# 3. (Optional) Seed the default admin user into the database
python seed_users.py

# 4. Start the FastAPI server with Uvicorn
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000