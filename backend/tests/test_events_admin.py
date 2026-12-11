"""Creating events: who may do it and which events are valid."""

import pytest

EVENT = {
    "code": "ROCK-2027",
    "name": "Rock Night",
    "venue": "Arena One, Pune",
    "category": "concert",
    "starts_at": "2027-02-01T19:30:00Z",
    "ticket_price": 499.5,
    "seats_available": 100,
}


def create_event(client, headers, **overrides):
    return client.post("/api/events", json={**EVENT, **overrides}, headers=headers)


class TestCreateEvent:
    def test_admin_creates_an_event(self, client, admin_headers):
        response = create_event(client, admin_headers)

        assert response.status_code == 201
        body = response.json()
        assert isinstance(body["id"], int)
        assert body["code"] == "ROCK-2027"
        assert body["ticket_price"] == 499.5
        assert body["seats_available"] == 100
        assert body["starts_at"].startswith("2027-02-01T19:30:00")

    def test_requires_a_token(self, client):
        response = create_event(client, headers={})

        assert response.status_code == 401

    def test_rejects_a_garbage_token(self, client):
        response = create_event(client, headers={"Authorization": "Bearer not-a-jwt"})

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid or expired token."

    def test_rejects_an_expired_token(self, client, clock, admin_headers):
        clock.current = clock.current.replace(year=2028)

        assert create_event(client, admin_headers).status_code == 401

    def test_is_admin_only(self, client, user_headers):
        response = create_event(client, user_headers)

        assert response.status_code == 403
        assert response.json()["detail"] == "Only admins can do this."

    def test_rejects_a_duplicate_event_code_ignoring_case(self, client, admin_headers):
        create_event(client, admin_headers)

        response = create_event(client, admin_headers, code=" rock-2027 ", name="Another")

        assert response.status_code == 409
        assert response.json()["detail"] == "An event with code ROCK-2027 already exists."

    @pytest.mark.parametrize(
        "field, value",
        [
            ("category", "circus"),
            ("ticket_price", -1),
            ("ticket_price", 10.555),
            ("seats_available", -5),
            ("seats_available", 2.5),
            ("name", "   "),
            ("code", ""),
            ("starts_at", "next tuesday"),
        ],
    )
    def test_rejects_invalid_fields(self, client, admin_headers, field, value):
        assert create_event(client, admin_headers, **{field: value}).status_code == 422
