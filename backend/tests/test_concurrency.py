"""Many buyers at once: the database, not luck, must stop overselling."""

from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from decimal import Decimal

from app.database import build_session_factory
from app.errors import DomainError
from app.models import Event, User
from app.services.bookings import BookingService


def _seed(factory):
    with factory() as session:
        buyers = [
            User(email=f"u{i}@x.io", password_hash="-", created_at=datetime.now(UTC))
            for i in range(20)
        ]
        event = Event(
            code="HOT",
            name="Hot",
            venue="V",
            category="concert",
            starts_at=datetime(2027, 6, 1, tzinfo=UTC),
            ticket_price=Decimal("10"),
            seats_available=5,
        )
        session.add_all([*buyers, event])
        session.commit()
        return [b.id for b in buyers], event.id


def _attempt(factory, clock, action):
    with factory() as session:
        try:
            action(BookingService(session, clock), session)
            return True
        except DomainError:
            return False


def test_twenty_parallel_buyers_cannot_oversell_five_seats(settings, clock):
    factory = build_session_factory(settings.database_url)
    buyer_ids, event_id = _seed(factory)

    def buy(user_id):
        def action(service, session):
            service.book(session.get(User, user_id), event_id, 1)

        return _attempt(factory, clock, action)

    with ThreadPoolExecutor(max_workers=20) as pool:
        results = list(pool.map(buy, buyer_ids))

    assert results.count(True) == 5
    with factory() as session:
        assert session.get(Event, event_id).seats_available == 0


def test_parallel_cancels_of_one_booking_return_its_seats_once(settings, clock):
    factory = build_session_factory(settings.database_url)
    buyer_ids, event_id = _seed(factory)
    with factory() as session:
        booking = BookingService(session, clock).book(session.get(User, buyer_ids[0]), event_id, 3)

    def cancel(_):
        def action(service, session):
            service.cancel(session.get(User, buyer_ids[0]), booking.id)

        return _attempt(factory, clock, action)

    with ThreadPoolExecutor(max_workers=10) as pool:
        results = list(pool.map(cancel, range(10)))

    assert results.count(True) == 1
    with factory() as session:
        assert session.get(Event, event_id).seats_available == 5
