"""Bookings: reserving seats for an event and listing a user's bookings."""

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.config import Clock
from app.errors import BusinessRuleError, ConflictError, NotFoundError, PermissionDeniedError
from app.models import Booking, BookingStatus, Event, User


class BookingService:
    def __init__(self, session: Session, clock: Clock) -> None:
        self._session = session
        self._clock = clock

    def book(self, user: User, event_id: int, tickets: int) -> Booking:
        if tickets < 1:
            raise BusinessRuleError("The number of tickets must be at least 1.")
        now = self._clock.now()

        # One conditional UPDATE both checks and takes the seats, so two concurrent requests
        # can never sell the same seat: the database applies them one after the other.
        taken = self._session.execute(
            update(Event)
            .where(Event.id == event_id, Event.seats_available >= tickets, Event.starts_at > now)
            .values(seats_available=Event.seats_available - tickets)
        )
        if taken.rowcount == 0:
            self._session.rollback()
            raise self._why_seats_could_not_be_taken(event_id, now)

        event = self._session.get(Event, event_id, populate_existing=True)
        booking = Booking(
            user_id=user.id,
            event=event,
            tickets=tickets,
            total_price=event.ticket_price * tickets,
            booked_at=now,
        )
        self._session.add(booking)
        self._session.commit()
        return booking

    def cancel(self, user: User, booking_id: int) -> Booking:
        booking = self._session.get(Booking, booking_id)
        if booking is None:
            raise NotFoundError(f"Booking {booking_id} not found.")
        if booking.user_id != user.id:
            raise PermissionDeniedError("You can only cancel your own bookings.")
        if booking.status == BookingStatus.CANCELLED:
            raise ConflictError("This booking is already cancelled.")
        if booking.event.starts_at <= self._clock.now():
            raise BusinessRuleError(
                "This event has already started; it can no longer be cancelled."
            )

        # Flip the status only if it is still confirmed: of two concurrent cancels, one wins
        # and the other changes nothing, so the seats are returned exactly once.
        flipped = self._session.execute(
            update(Booking)
            .where(Booking.id == booking_id, Booking.status == BookingStatus.CONFIRMED)
            .values(status=BookingStatus.CANCELLED)
        )
        if flipped.rowcount == 0:
            self._session.rollback()
            raise ConflictError("This booking is already cancelled.")
        self._session.execute(
            update(Event)
            .where(Event.id == booking.event_id)
            .values(seats_available=Event.seats_available + booking.tickets)
        )
        self._session.commit()
        self._session.refresh(booking)
        return booking

    def for_user(self, user: User) -> list[Booking]:
        query = select(Booking).where(Booking.user_id == user.id)
        return list(
            self._session.scalars(query.order_by(Booking.booked_at.desc(), Booking.id.desc()))
        )

    def _why_seats_could_not_be_taken(self, event_id: int, now) -> Exception:
        event = self._session.get(Event, event_id)
        if event is None:
            return NotFoundError(f"Event {event_id} not found.")
        if event.starts_at <= now:
            return BusinessRuleError("This event has already started and cannot be booked.")
        if event.seats_available == 0:
            return BusinessRuleError("This event is sold out.")
        return BusinessRuleError(
            f"Only {event.seats_available} seats are available for this event."
        )
