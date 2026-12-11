"""Event catalogue: creating and maintaining events."""

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import Clock
from app.errors import ConflictError
from app.models import Event
from app.schemas import EventCreate


class EventService:
    def __init__(self, session: Session, clock: Clock) -> None:
        self._session = session
        self._clock = clock

    def create(self, details: EventCreate) -> Event:
        self._ensure_code_is_free(details.code)
        event = Event(**details.model_dump())
        self._session.add(event)
        self._commit_or_conflict(details.code)
        return event

    def _ensure_code_is_free(self, code: str) -> None:
        if self._session.scalar(select(Event.id).where(Event.code == code)) is not None:
            raise _duplicate_code(code)

    def _commit_or_conflict(self, code: str) -> None:
        # The unique index is the real guard; the pre-check above just gives a nicer path.
        try:
            self._session.commit()
        except IntegrityError as error:
            self._session.rollback()
            raise _duplicate_code(code) from error


def _duplicate_code(code: str) -> ConflictError:
    return ConflictError(f"An event with code {code} already exists.")
