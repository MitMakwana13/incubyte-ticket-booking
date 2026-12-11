"""Event catalogue: creating and maintaining events."""

from sqlalchemy import Select, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import Clock
from app.errors import BusinessRuleError, ConflictError, NotFoundError
from app.models import Event
from app.schemas import EventCreate, EventDetails, EventFilters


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

    def get(self, event_id: int) -> Event:
        event = self._session.get(Event, event_id)
        if event is None:
            raise NotFoundError(f"Event {event_id} not found.")
        return event

    def update(self, event_id: int, details: EventDetails) -> Event:
        event = self.get(event_id)
        if details.code != event.code:
            self._ensure_code_is_free(details.code)
        for field, value in details.model_dump().items():
            setattr(event, field, value)
        self._commit_or_conflict(details.code)
        return event

    def add_seats(self, event_id: int, seats: int) -> Event:
        if seats < 1:
            raise BusinessRuleError("The number of seats to add must be at least 1.")
        event = self.get(event_id)
        # Increment in SQL, not in Python, so a booking running at the same time is not lost.
        self._session.execute(
            update(Event)
            .where(Event.id == event_id)
            .values(seats_available=Event.seats_available + seats)
        )
        self._session.commit()
        self._session.refresh(event)
        return event

    def delete(self, event_id: int) -> None:
        self._session.delete(self.get(event_id))
        self._session.commit()

    def upcoming(self, filters: EventFilters | None = None) -> list[Event]:
        """Events that have not started yet, soonest first, narrowed by optional filters."""
        query = select(Event).where(Event.starts_at > self._clock.now())
        if filters is not None:
            query = _apply_filters(query, filters)
        return list(self._session.scalars(query.order_by(Event.starts_at, Event.id)))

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


def _apply_filters(query: Select, filters: EventFilters) -> Select:
    _ensure_ranges_are_ordered(filters)
    if filters.name:
        query = query.where(Event.name.ilike(f"%{filters.name.strip()}%"))
    if filters.venue:
        query = query.where(Event.venue.ilike(f"%{filters.venue.strip()}%"))
    if filters.category is not None:
        query = query.where(Event.category == filters.category)
    if filters.date_from is not None:
        query = query.where(Event.starts_at >= filters.date_from)
    if filters.date_to is not None:
        query = query.where(Event.starts_at <= filters.date_to)
    if filters.price_min is not None:
        query = query.where(Event.ticket_price >= filters.price_min)
    if filters.price_max is not None:
        query = query.where(Event.ticket_price <= filters.price_max)
    return query


def _ensure_ranges_are_ordered(filters: EventFilters) -> None:
    prices = (filters.price_min, filters.price_max)
    if None not in prices and prices[0] > prices[1]:
        raise BusinessRuleError("price_min must not be greater than price_max.")
    dates = (filters.date_from, filters.date_to)
    if None not in dates and dates[0] > dates[1]:
        raise BusinessRuleError("date_from must not be later than date_to.")
