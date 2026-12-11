"""Application settings and the clock abstraction used for every time-based rule."""

import os
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Protocol


class Clock(Protocol):
    def now(self) -> datetime: ...


class SystemClock:
    def now(self) -> datetime:
        return datetime.now(UTC)


@dataclass(frozen=True)
class Settings:
    database_url: str = "sqlite:///./tickets.db"
    jwt_secret: str = "dev-only-secret-change-me-in-production"
    jwt_ttl_minutes: int = 60
    admin_emails: frozenset[str] = frozenset()
    clock: Clock = field(default_factory=SystemClock)

    @classmethod
    def from_env(cls) -> "Settings":
        admins = os.getenv("ADMIN_EMAILS", "")
        return cls(
            database_url=os.getenv("DATABASE_URL", cls.database_url),
            jwt_secret=os.getenv("JWT_SECRET", cls.jwt_secret),
            jwt_ttl_minutes=int(os.getenv("JWT_TTL_MINUTES", cls.jwt_ttl_minutes)),
            admin_emails=frozenset(e.strip().lower() for e in admins.split(",") if e.strip()),
        )
