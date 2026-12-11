"""Shared fixtures: every test gets a fresh SQLite file database and a controllable clock."""

from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

NOW = datetime(2027, 1, 15, 12, 0, tzinfo=UTC)
ADMIN_EMAIL = "admin@example.com"
PASSWORD = "s3cret-pass"


class FakeClock:
    """A clock the tests can move, so time-based rules are tested without sleeping."""

    def __init__(self, now: datetime) -> None:
        self.current = now

    def now(self) -> datetime:
        return self.current


@pytest.fixture
def clock() -> FakeClock:
    return FakeClock(NOW)


@pytest.fixture
def settings(tmp_path, clock) -> Settings:
    return Settings(
        database_url=f"sqlite:///{tmp_path / 'test.db'}",
        jwt_secret="test-secret-that-is-long-enough-for-hs256",
        admin_emails=frozenset({ADMIN_EMAIL}),
        clock=clock,
    )


@pytest.fixture
def client(settings):
    with TestClient(create_app(settings)) as test_client:
        yield test_client


def auth_headers(client: TestClient, email: str) -> dict[str, str]:
    """Register (if needed) and log in, returning the Authorization header for that user."""
    client.post("/api/auth/register", json={"email": email, "password": PASSWORD})
    response = client.post("/api/auth/login", json={"email": email, "password": PASSWORD})
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture
def user_headers(client) -> dict[str, str]:
    return auth_headers(client, "alice@example.com")


@pytest.fixture
def admin_headers(client) -> dict[str, str]:
    return auth_headers(client, ADMIN_EMAIL)
