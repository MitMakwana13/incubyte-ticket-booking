"""A user's own bookings (GET /api/bookings/me) and cancelling them."""

from datetime import timedelta

import pytest

from tests.conftest import auth_headers
from tests.test_bookings import book, seats_left
from tests.test_events_admin import create_event


@pytest.fixture
def event(client, admin_headers):
    """Rock Night: 2027-02-01 19:30 UTC, 5 seats."""
    return create_event(client, admin_headers, seats_available=5).json()


@pytest.fixture
def booking(client, user_headers, event):
    return book(client, user_headers, event["id"], 2).json()


def cancel(client, headers, booking_id):
    return client.post(f"/api/bookings/{booking_id}/cancel", headers=headers)


class TestMyBookings:
    def test_lists_only_the_callers_bookings_newest_first(self, client, clock, user_headers, event):
        bob = auth_headers(client, "bob@example.com")
        first = book(client, user_headers, event["id"], 1).json()
        book(client, bob, event["id"], 1)
        clock.current += timedelta(minutes=5)
        second = book(client, user_headers, event["id"], 1).json()

        mine = client.get("/api/bookings/me", headers=user_headers).json()

        assert [b["id"] for b in mine] == [second["id"], first["id"]]

    def test_requires_a_token(self, client):
        assert client.get("/api/bookings/me").status_code == 401


class TestCancelBooking:
    def test_cancels_and_returns_the_seats(self, client, user_headers, event, booking):
        response = cancel(client, user_headers, booking["id"])

        assert response.status_code == 200
        assert response.json()["status"] == "cancelled"
        assert seats_left(client, user_headers, event["id"]) == 5

    def test_keeps_the_cancelled_booking_in_my_bookings(self, client, user_headers, booking):
        cancel(client, user_headers, booking["id"])

        mine = client.get("/api/bookings/me", headers=user_headers).json()

        assert [(b["id"], b["status"]) for b in mine] == [(booking["id"], "cancelled")]

    def test_only_the_user_who_booked_can_cancel(self, client, user_headers, event, booking):
        bob = auth_headers(client, "bob@example.com")

        response = cancel(client, bob, booking["id"])

        assert response.status_code == 403
        assert response.json()["detail"] == "You can only cancel your own bookings."
        assert seats_left(client, user_headers, event["id"]) == 3

    def test_not_even_an_admin_can_cancel_someone_elses_booking(
        self, client, admin_headers, booking
    ):
        assert cancel(client, admin_headers, booking["id"]).status_code == 403

    def test_cannot_cancel_twice(self, client, user_headers, event, booking):
        cancel(client, user_headers, booking["id"])

        response = cancel(client, user_headers, booking["id"])

        assert response.status_code == 409
        assert response.json()["detail"] == "This booking is already cancelled."
        assert seats_left(client, user_headers, event["id"]) == 5

    def test_cannot_cancel_once_the_event_has_started(self, client, clock, booking):
        clock.current = clock.current.replace(month=2, day=1, hour=19, minute=30)
        alice = auth_headers(client, "alice@example.com")  # log in again at the new time

        response = cancel(client, alice, booking["id"])

        assert response.status_code == 400
        assert (
            response.json()["detail"]
            == "This event has already started; it can no longer be cancelled."
        )

    def test_unknown_booking_is_404(self, client, user_headers):
        response = cancel(client, user_headers, 999)

        assert response.status_code == 404
        assert response.json()["detail"] == "Booking 999 not found."

    def test_requires_a_token(self, client, booking):
        assert cancel(client, {}, booking["id"]).status_code == 401
