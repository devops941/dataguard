"""
DataGuard – FastAPI application entry point.
"""
import logging
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.database import connect_db, close_db

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------

logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    format="%(asctime)s  %(levelname)-8s  %(name)s  %(message)s",
)
logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Lifespan
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Connect to MongoDB on start-up, seed default users, and close on shut-down."""
    logger.info("Starting %s v%s …", settings.APP_NAME, settings.APP_VERSION)
    await connect_db()

    # Automatically seed demo users if they don't exist
    try:
        from app.core.database import get_database
        from app.repositories.user_repo import UserRepository
        from app.core.security import hash_password

        db = get_database()
        user_repo = UserRepository(db)
        default_users = [
            ("admin@dataguard.io", "dataguard123", "DataGuard Admin", "admin"),
            ("admin@buyerdna.com", "dataguard123", "BuyerDNA Admin", "admin"),
            ("user_gokul@dataguard.io", "dataguard123", "Gokul", "admin"),
        ]
        for email, password, full_name, role in default_users:
            if not await user_repo.email_exists(email):
                await user_repo.create_user(
                    email=email,
                    hashed_password=hash_password(password),
                    full_name=full_name,
                    role=role,
                )
                logger.info("Initialized default user: %s", email)
    except Exception as exc:
        logger.warning("Could not auto-seed default users: %s", exc)

    yield
    logger.info("Shutting down %s …", settings.APP_NAME)
    await close_db()


# ---------------------------------------------------------------------------
# Application factory
# ---------------------------------------------------------------------------

def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "Automated Dataset Quality Inspection & Reliability API. "
            "Upload datasets, run profiling, quality checks, outlier detection, "
            "apply cleaning operations, and generate reports."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
        debug=settings.DEBUG,
    )

    # -----------------------------------------------------------------------
    # CORS
    # -----------------------------------------------------------------------
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # -----------------------------------------------------------------------
    # Routers
    # -----------------------------------------------------------------------
    app.include_router(api_router)

    # -----------------------------------------------------------------------
    # Health check
    # -----------------------------------------------------------------------
    @app.get(
        "/health",
        tags=["Health"],
        summary="Health check",
        response_model=dict,
    )
    async def health() -> dict:
        """Return application health status."""
        return {
            "status": "ok",
            "app": settings.APP_NAME,
            "version": settings.APP_VERSION,
        }

    # -----------------------------------------------------------------------
    # Exception handlers
    # -----------------------------------------------------------------------

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        errors = exc.errors()
        logger.debug("Validation error on %s: %s", request.url, errors)
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "detail": "Request validation failed",
                "errors": [
                    {
                        "loc": list(e.get("loc", [])),
                        "msg": e.get("msg", ""),
                        "type": e.get("type", ""),
                    }
                    for e in errors
                ],
            },
        )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(
        request: Request, exc: HTTPException
    ) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail},
            headers=getattr(exc, "headers", None),
        )

    @app.exception_handler(Exception)
    async def generic_exception_handler(
        request: Request, exc: Exception
    ) -> JSONResponse:
        logger.error("Unhandled exception on %s: %s", request.url, exc, exc_info=True)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "An internal server error occurred."},
        )

    return app


# ---------------------------------------------------------------------------
# WSGI / ASGI entry point
# ---------------------------------------------------------------------------

app = create_app()
