"""Demo data for local runs: python -m app.seed (safe to run more than once)."""

from datetime import timedelta, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import sessionmaker

from app.config import Clock, Settings, SystemClock
from app.database import build_session_factory
from app.models import Event, User
from app.security import hash_password

# Local demo accounts only. They are documented in the README and grant nothing elsewhere.
DEMO_ADMIN_EMAIL = "admin@ticketly.dev"
DEMO_USER_EMAIL = "fan@ticketly.dev"
DEMO_PASSWORD = "demo-pass-123"

IST = timezone(timedelta(hours=5, minutes=30), "IST")

# (code, name, venue, category, days from now, hour in IST, price, seats)
_EVENTS = [
    ("NEON-27", "Neon Nights Live", "Arena One, Pune", "concert", 5, 19, "1499", 250),
    ("PYCON-IN", "PyCon India Meetup", "Expo Centre, Ahmedabad", "conference", 12, 9, "799", 120),
    ("DERBY-27", "City Derby", "Main Stadium, Mumbai", "sports", 3, 16, "350", 500),
    ("HAMLET", "Hamlet Reimagined", "Prithvi Theatre, Mumbai", "theatre", 9, 20, "600", 80),
    ("JAZZ-SUN", "Sunday Jazz Brunch", "Blue Frog, Pune", "concert", 1, 12, "999", 2),
    (
        "REACTCONF",
        "React Day Bengaluru",
        "NIMHANS Centre, Bengaluru",
        "conference",
        30,
        10,
        "2499",
        300,
    ),
    ("SOLD-OUT", "Unplugged: Last Show", "Hard Rock Cafe, Pune", "concert", 7, 21, "1200", 0),
]


def seed(session_factory: sessionmaker, clock: Clock) -> None:
    now = clock.now()
    with session_factory() as session:
        for email, is_admin in [(DEMO_ADMIN_EMAIL, True), (DEMO_USER_EMAIL, False)]:
            if session.scalar(select(User.id).where(User.email == email)) is None:
                session.add(
                    User(
                        email=email,
                        password_hash=hash_password(DEMO_PASSWORD),
                        is_admin=is_admin,
                        created_at=now,
                    )
                )
        for code, name, venue, category, days, hour, price, seats in _EVENTS:
            if session.scalar(select(Event.id).where(Event.code == code)) is None:
                starts_at = (now.astimezone(IST) + timedelta(days=days)).replace(
                    hour=hour, minute=0, second=0, microsecond=0
                )
                session.add(
                    Event(
                        code=code,
                        name=name,
                        venue=venue,
                        category=category,
                        starts_at=starts_at,
                        ticket_price=Decimal(price),
                        seats_available=seats,
                    )
                )
        session.commit()


if __name__ == "__main__":
    settings = Settings.from_env()
    seed(build_session_factory(settings.database_url), SystemClock())
    print(f"Seeded. Admin: {DEMO_ADMIN_EMAIL}  User: {DEMO_USER_EMAIL}  Password: {DEMO_PASSWORD}")
