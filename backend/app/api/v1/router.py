from fastapi import APIRouter

from app.api.v1.endpoints.auth import router as auth_router
from app.api.v1.endpoints.datasets import router as datasets_router
from app.api.v1.endpoints.jobs import router as jobs_router
from app.api.v1.endpoints.reports import router as reports_router

# Root v1 router – all sub-routers are mounted under /api/v1
api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth_router)
api_router.include_router(datasets_router)
api_router.include_router(jobs_router)
api_router.include_router(reports_router)
