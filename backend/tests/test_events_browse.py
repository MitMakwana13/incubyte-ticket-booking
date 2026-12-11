"""Listing and searching events. Both are open to any logged-in user."""

import pytest

from tests.test_events_admin import create_event


@pytest.fixture
def catalogue(client, admin_headers):
    """Four events around the fixed clock (now = 2027-01-15 12:00 UTC); one is in the past."""
    events = [
        {"code": "PAST", "name": "Yesterday's Gig", "starts_at": "2027-01-14T19:00:00Z"},
        {
            "code": "JAZZ",
            "name": "Jazz Evening",
            "venue": "Blue Hall, Pune",
            "starts_at": "2027-03-10T19:00:00Z",
            "ticket_price": 800,
        },
        {
            "code": "DEVCON",
            "name": "DevCon India",
            "venue": "Expo Centre, Ahmedabad",
            "category": "conference",
            "starts_at": "2027-02-20T09:00:00Z",
            "ticket_price": 2500,
        },
        {
            "code": "DERBY",
            "name": "City Derby",
            "venue": "Main Stadium, Pune",
            "category": "sports",
            "starts_at": "2027-01-20T16:00:00Z",
            "ticket_price": 300,
        },
    ]
    for event in events:
        assert create_event(client, admin_headers, **event).status_code == 201


def codes(response):
    assert response.status_code == 200, response.text
    return [event["code"] for event in response.json()]


class TestListEvents:
    def test_lists_only_upcoming_events_soonest_first(self, client, user_headers, catalogue):
        response = client.get("/api/events", headers=user_headers)

        assert codes(response) == ["DERBY", "DEVCON", "JAZZ"]

    def test_requires_a_token(self, client):
        assert client.get("/api/events").status_code == 401


class TestSearchEvents:
    def search(self, client, headers, **params):
        return codes(client.get("/api/events/search", params=params, headers=headers))

    def test_without_filters_returns_all_upcoming_events(self, client, user_headers, catalogue):
        assert self.search(client, user_headers) == ["DERBY", "DEVCON", "JAZZ"]

    def test_by_partial_name_ignoring_case(self, client, user_headers, catalogue):
        assert self.search(client, user_headers, name="jazz") == ["JAZZ"]

    def test_by_partial_venue(self, client, user_headers, catalogue):
        assert self.search(client, user_headers, venue="pune") == ["DERBY", "JAZZ"]

    def test_by_category(self, client, user_headers, catalogue):
        assert self.search(client, user_headers, category="conference") == ["DEVCON"]

    def test_by_date_range_inclusive(self, client, user_headers, catalogue):
        found = self.search(
            client, user_headers, date_from="2027-01-20T16:00:00Z", date_to="2027-02-20T09:00:00Z"
        )

        assert found == ["DERBY", "DEVCON"]

    def test_by_price_range_inclusive(self, client, user_headers, catalogue):
        assert self.search(client, user_headers, price_min=300, price_max=800) == ["DERBY", "JAZZ"]

    def test_filters_combine(self, client, user_headers, catalogue):
        assert self.search(client, user_headers, venue="pune", price_min=500) == ["JAZZ"]

    def test_never_returns_past_events(self, client, user_headers, catalogue):
        assert self.search(client, user_headers, name="gig") == []

    def test_rejects_an_unknown_category(self, client, user_headers):
        response = client.get("/api/events/search?category=circus", headers=user_headers)

        assert response.status_code == 422

    def test_rejects_an_inverted_price_range(self, client, user_headers):
        response = client.get(
            "/api/events/search?price_min=500&price_max=100", headers=user_headers
        )

        assert response.status_code == 400
        assert response.json()["detail"] == "price_min must not be greater than price_max."

    def test_rejects_an_inverted_date_range(self, client, user_headers):
        response = client.get(
            "/api/events/search?date_from=2027-03-01T00:00:00Z&date_to=2027-02-01T00:00:00Z",
            headers=user_headers,
        )

        assert response.status_code == 400
        assert response.json()["detail"] == "date_from must not be later than date_to."
