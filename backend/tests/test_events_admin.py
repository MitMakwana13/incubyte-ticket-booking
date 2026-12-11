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


DETAILS = {key: value for key, value in EVENT.items() if key != "seats_available"}


class TestUpdateEvent:
    def test_admin_updates_details_but_not_seats(self, client, admin_headers):
        event_id = create_event(client, admin_headers).json()["id"]

        response = client.put(
            f"/api/events/{event_id}",
            json={**DETAILS, "name": "Rock Night II", "ticket_price": 650, "seats_available": 1},
            headers=admin_headers,
        )

        assert response.status_code == 200
        assert response.json()["name"] == "Rock Night II"
        assert response.json()["ticket_price"] == 650
        assert response.json()["seats_available"] == 100

    def test_keeping_its_own_code_is_fine(self, client, admin_headers):
        event_id = create_event(client, admin_headers).json()["id"]

        response = client.put(f"/api/events/{event_id}", json=DETAILS, headers=admin_headers)

        assert response.status_code == 200

    def test_rejects_taking_another_events_code(self, client, admin_headers):
        create_event(client, admin_headers, code="TAKEN")
        event_id = create_event(client, admin_headers).json()["id"]

        response = client.put(
            f"/api/events/{event_id}", json={**DETAILS, "code": "taken"}, headers=admin_headers
        )

        assert response.status_code == 409
        assert response.json()["detail"] == "An event with code TAKEN already exists."

    def test_unknown_event_is_404(self, client, admin_headers):
        response = client.put("/api/events/999", json=DETAILS, headers=admin_headers)

        assert response.status_code == 404
        assert response.json()["detail"] == "Event 999 not found."

    def test_is_admin_only(self, client, admin_headers, user_headers):
        event_id = create_event(client, admin_headers).json()["id"]

        response = client.put(f"/api/events/{event_id}", json=DETAILS, headers=user_headers)

        assert response.status_code == 403


class TestDeleteEvent:
    def test_admin_deletes_an_event(self, client, admin_headers):
        event_id = create_event(client, admin_headers).json()["id"]

        response = client.delete(f"/api/events/{event_id}", headers=admin_headers)

        assert response.status_code == 204
        assert client.get("/api/events", headers=admin_headers).json() == []

    def test_unknown_event_is_404(self, client, admin_headers):
        assert client.delete("/api/events/999", headers=admin_headers).status_code == 404

    def test_is_admin_only(self, client, admin_headers, user_headers):
        event_id = create_event(client, admin_headers).json()["id"]

        assert client.delete(f"/api/events/{event_id}", headers=user_headers).status_code == 403


class TestAddSeats:
    def add_seats(self, client, headers, event_id, seats):
        return client.post(
            f"/api/events/{event_id}/add-seats", json={"seats": seats}, headers=headers
        )

    def test_admin_adds_seats(self, client, admin_headers):
        event_id = create_event(client, admin_headers).json()["id"]

        response = self.add_seats(client, admin_headers, event_id, 50)

        assert response.status_code == 200
        assert response.json()["seats_available"] == 150

    @pytest.mark.parametrize("seats", [0, -10])
    def test_rejects_fewer_than_one_seat(self, client, admin_headers, seats):
        event_id = create_event(client, admin_headers).json()["id"]

        response = self.add_seats(client, admin_headers, event_id, seats)

        assert response.status_code == 400
        assert response.json()["detail"] == "The number of seats to add must be at least 1."

    def test_rejects_a_non_whole_number(self, client, admin_headers):
        event_id = create_event(client, admin_headers).json()["id"]

        assert self.add_seats(client, admin_headers, event_id, 2.5).status_code == 422

    def test_is_admin_only(self, client, admin_headers, user_headers):
        event_id = create_event(client, admin_headers).json()["id"]

        assert self.add_seats(client, user_headers, event_id, 5).status_code == 403

    def test_unknown_event_is_404(self, client, admin_headers):
        assert self.add_seats(client, admin_headers, 999, 5).status_code == 404
