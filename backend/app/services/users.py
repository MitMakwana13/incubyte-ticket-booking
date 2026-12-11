"""User accounts: registration."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import Clock
from app.errors import ConflictError
from app.models import User
from app.security import hash_password


class UserService:
    def __init__(self, session: Session, clock: Clock, admin_emails: frozenset[str]) -> None:
        self._session = session
        self._clock = clock
        self._admin_emails = admin_emails

    def register(self, email: str, password: str) -> User:
        if self._session.scalar(select(User).where(User.email == email)):
            raise ConflictError("An account with this email already exists.")
        user = User(
            email=email,
            password_hash=hash_password(password),
            is_admin=email in self._admin_emails,
            created_at=self._clock.now(),
        )
        self._session.add(user)
        self._session.commit()
        return user
