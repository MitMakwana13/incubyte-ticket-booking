"""POST /api/auth/register and /api/auth/login."""

from datetime import timedelta

from fastapi import APIRouter, Depends, status

from app.config import Settings
from app.dependencies import get_settings, get_user_service
from app.schemas import Credentials, TokenOut, UserOut
from app.security import issue_token
from app.services.users import UserService

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(body: Credentials, users: UserService = Depends(get_user_service)):
    return users.register(body.email, body.password)


@router.post("/login", response_model=TokenOut)
def login(
    body: Credentials,
    users: UserService = Depends(get_user_service),
    settings: Settings = Depends(get_settings),
):
    user = users.authenticate(body.email, body.password)
    token = issue_token(
        user.id,
        settings.jwt_secret,
        timedelta(minutes=settings.jwt_ttl_minutes),
        settings.clock.now(),
    )
    return TokenOut(access_token=token, user=user)
