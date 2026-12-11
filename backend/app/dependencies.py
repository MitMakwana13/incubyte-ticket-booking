"""FastAPI dependencies shared by the routers."""

from collections.abc import Iterator

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.config import Settings
from app.errors import AuthenticationError, PermissionDeniedError
from app.models import User
from app.security import read_token
from app.services.bookings import BookingService
from app.services.events import EventService
from app.services.users import UserService


def get_settings(request: Request) -> Settings:
    return request.app.state.settings


def get_session(request: Request) -> Iterator[Session]:
    with request.app.state.session_factory() as session:
        yield session


def get_user_service(
    session: Session = Depends(get_session), settings: Settings = Depends(get_settings)
) -> UserService:
    return UserService(session, settings.clock, settings.admin_emails)


def get_event_service(
    session: Session = Depends(get_session), settings: Settings = Depends(get_settings)
) -> EventService:
    return EventService(session, settings.clock)


_bearer = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    session: Session = Depends(get_session),
    settings: Settings = Depends(get_settings),
) -> User:
    if credentials is None:
        raise AuthenticationError("Not authenticated.")
    user = session.get(
        User, read_token(credentials.credentials, settings.jwt_secret, settings.clock.now())
    )
    if user is None:
        raise AuthenticationError("Invalid or expired token.")
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if not user.is_admin:
        raise PermissionDeniedError("Only admins can do this.")
    return user


def get_booking_service(
    session: Session = Depends(get_session), settings: Settings = Depends(get_settings)
) -> BookingService:
    return BookingService(session, settings.clock)
