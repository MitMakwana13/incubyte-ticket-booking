"""Booking tickets: POST /api/events/{id}/book."""

from datetime import timedelta

import pytest

from tests.conftest import auth_headers
from tests.test_events_admin import DETAILS, create_event


@pytest.fixture
def event(client, admin_headers):
    """Rock Night: 2027-02-01 19:30 UTC, 499.50 a ticket, 5 seats left."""
    return create_event(client, admin_headers, seats_available=5).json()


def book(client, headers, event_id, tickets):
    return client.post(f"/api/events/{event_id}/book", json={"tickets": tickets}, headers=headers)


def seats_left(client, headers, event_id):
    events = client.get("/api/events", headers=headers).json()
    return next(e["seats_available"] for e in events if e["id"] == event_id)


class TestBookTickets:
    def test_books_tickets_and_reduces_the_seats(self, client, user_headers, event):
        response = book(client, user_headers, event["id"], 2)

        assert response.status_code == 201
        booking = response.json()
        assert booking["tickets"] == 2
        assert booking["status"] == "confirmed"
        assert booking["event"]["id"] == event["id"]
        assert seats_left(client, user_headers, event["id"]) == 3

    def test_stores_total_price_and_booking_time(self, client, user_headers, event):
        booking = book(client, user_headers, event["id"], 2).json()

        assert booking["total_price"] == 999.0
        assert booking["booked_at"].startswith("2027-01-15T12:00:00")

    def test_total_price_uses_the_price_at_booking_time(
        self, client, admin_headers, user_headers, event
    ):
        book(client, user_headers, event["id"], 2)
        client.put(
            f"/api/events/{event['id']}",
            json={**DETAILS, "ticket_price": 1000},
            headers=admin_headers,
        )

        bookings = client.get("/api/bookings/me", headers=user_headers).json()

        assert bookings[0]["total_price"] == 999.0

    def test_can_book_every_remaining_seat(self, client, user_headers, event):
        assert book(client, user_headers, event["id"], 5).status_code == 201
        assert seats_left(client, user_headers, event["id"]) == 0

    def test_rejects_more_tickets_than_seats_and_keeps_the_seats(self, client, user_headers, event):
        response = book(client, user_headers, event["id"], 6)

        assert response.status_code == 400
        assert response.json()["detail"] == "Only 5 seats are available for this event."
        assert seats_left(client, user_headers, event["id"]) == 5

    def test_rejects_booking_a_sold_out_event(self, client, user_headers, event):
        book(client, user_headers, event["id"], 5)

        response = book(client, user_headers, event["id"], 1)

        assert response.status_code == 400
        assert response.json()["detail"] == "This event is sold out."

    @pytest.mark.parametrize("tickets", [0, -2])
    def test_rejects_fewer_than_one_ticket_and_keeps_the_seats(
        self, client, user_headers, event, tickets
    ):
        response = book(client, user_headers, event["id"], tickets)

        assert response.status_code == 400
        assert response.json()["detail"] == "The number of tickets must be at least 1."
        assert seats_left(client, user_headers, event["id"]) == 5

    @pytest.mark.parametrize("tickets", [1.5, "two", None])
    def test_rejects_a_non_whole_number_of_tickets(self, client, user_headers, event, tickets):
        response = book(client, user_headers, event["id"], tickets)

        assert response.status_code == 422
        assert seats_left(client, user_headers, event["id"]) == 5

    def test_rejects_an_event_that_has_started(self, client, clock, event):
        clock.current = clock.current.replace(month=2, day=1, hour=19, minute=30)
        user_headers = auth_headers(client, "late@example.com")  # log in at the new time

        response = book(client, user_headers, event["id"], 1)

        assert response.status_code == 400
        assert response.json()["detail"] == "This event has already started and cannot be booked."

    def test_can_still_book_one_minute_before_the_start(self, client, clock, event):
        start = clock.current.replace(month=2, day=1, hour=19, minute=30)
        clock.current = start - timedelta(minutes=1)
        user_headers = auth_headers(client, "just-in-time@example.com")

        assert book(client, user_headers, event["id"], 1).status_code == 201

    def test_unknown_event_is_404(self, client, user_headers):
        assert book(client, user_headers, 999, 1).status_code == 404

    def test_requires_a_token(self, client, event):
        assert book(client, {}, event["id"], 1).status_code == 401
