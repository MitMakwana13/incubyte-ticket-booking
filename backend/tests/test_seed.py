"""The demo seed gives reviewers an admin and a few upcoming events, and is safe to re-run."""

from sqlalchemy import func, select

from app.database import build_session_factory
from app.models import Event, User
from app.seed import DEMO_ADMIN_EMAIL, seed


def test_seed_creates_an_admin_and_upcoming_events_once(settings, clock):
    factory = build_session_factory(settings.database_url)

    seed(factory, clock)
    seed(factory, clock)

    with factory() as session:
        admin = session.scalar(select(User).where(User.email == DEMO_ADMIN_EMAIL))
        assert admin is not None and admin.is_admin
        assert session.scalar(select(func.count(User.id))) == 2
        events = session.scalars(select(Event)).all()
        assert len(events) >= 6
        assert all(event.starts_at > clock.now() for event in events)
