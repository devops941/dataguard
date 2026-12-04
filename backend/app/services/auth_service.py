import logging
from datetime import datetime, timezone

from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.config import settings
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.repositories.user_repo import UserRepository
from app.schemas.auth import LoginRequest, TokenResponse, UserCreate, UserResponse

logger = logging.getLogger(__name__)


def _user_doc_to_response(doc: dict) -> UserResponse:
    return UserResponse(
        id=doc["id"],
        email=doc["email"],
        full_name=doc["full_name"],
        role=doc["role"],
        is_active=doc.get("is_active", True),
        created_at=doc["created_at"],
        updated_at=doc.get("updated_at"),
    )


def _make_token_response(user_id: str) -> TokenResponse:
    data = {"sub": user_id}
    access_token = create_access_token(data)
    refresh_token = create_refresh_token(data)
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


class AuthService:
    # ------------------------------------------------------------------
    # Login
    # ------------------------------------------------------------------

    @staticmethod
    async def login(email: str, password: str, db: AsyncIOMotorDatabase) -> TokenResponse:
        """
        Validate credentials and return a token pair.

        Raises HTTP 401 on invalid credentials or disabled account.
        """
        repo = UserRepository(db)
        user = await repo.find_by_email(email)

        if user is None or not verify_password(password, user.get("hashed_password", "")):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )

        if not user.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is disabled",
            )

        logger.info("User %s logged in.", user["email"])
        return _make_token_response(user["id"])

    # ------------------------------------------------------------------
    # Refresh
    # ------------------------------------------------------------------

    @staticmethod
    async def refresh_token(refresh_token: str, db: AsyncIOMotorDatabase) -> TokenResponse:
        """
        Validate a refresh token and issue a fresh token pair.

        Raises HTTP 401 for invalid / expired tokens.
        """
        payload = decode_token(refresh_token)

        if payload.get("type") != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type",
                headers={"WWW-Authenticate": "Bearer"},
            )

        user_id: str = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Malformed token",
                headers={"WWW-Authenticate": "Bearer"},
            )

        repo = UserRepository(db)
        user = await repo.find_by_id(user_id)
        if user is None or not user.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found or disabled",
                headers={"WWW-Authenticate": "Bearer"},
            )

        return _make_token_response(user["id"])

    # ------------------------------------------------------------------
    # Get current user
    # ------------------------------------------------------------------

    @staticmethod
    async def get_current_user(token: str, db: AsyncIOMotorDatabase) -> UserResponse:
        """Decode *token* and return the corresponding user."""
        payload = decode_token(token)
        user_id: str = payload.get("sub")

        repo = UserRepository(db)
        user = await repo.find_by_id(user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )
        return _user_doc_to_response(user)

    # ------------------------------------------------------------------
    # Registration
    # ------------------------------------------------------------------

    @staticmethod
    async def create_user(user_create: UserCreate, db: AsyncIOMotorDatabase) -> UserResponse:
        """
        Register a new user.

        Raises HTTP 409 when the e-mail is already in use.
        """
        repo = UserRepository(db)

        if await repo.email_exists(user_create.email):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email address already registered",
            )

        hashed = hash_password(user_create.password)
        user_id = await repo.create_user(
            email=user_create.email,
            hashed_password=hashed,
            full_name=user_create.full_name,
            role=user_create.role,
        )

        user = await repo.find_by_id(user_id)
        logger.info("New user registered: %s", user["email"])
        return _user_doc_to_response(user)
