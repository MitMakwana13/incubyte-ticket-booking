"""FastAPI dependencies shared by the routers."""

from collections.abc import Iterator

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.config import Settings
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
