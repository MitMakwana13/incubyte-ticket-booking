"""POST /api/auth/register and /api/auth/login."""

from fastapi import APIRouter, Depends, status

from app.dependencies import get_user_service
from app.schemas import Credentials, UserOut
from app.services.users import UserService

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(body: Credentials, users: UserService = Depends(get_user_service)):
    return users.register(body.email, body.password)
