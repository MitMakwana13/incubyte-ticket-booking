from tests.conftest import ADMIN_EMAIL, PASSWORD


def register(client, email="alice@example.com", password=PASSWORD):
    return client.post("/api/auth/register", json={"email": email, "password": password})


class TestRegister:
    def test_registers_a_new_user_without_exposing_the_password(self, client):
        response = register(client)

        assert response.status_code == 201
        body = response.json()
        assert body["email"] == "alice@example.com"
        assert body["is_admin"] is False
        assert "password" not in body and "password_hash" not in body

    def test_email_is_case_insensitive_and_trimmed(self, client):
        response = register(client, email="  Alice@Example.COM ")

        assert response.json()["email"] == "alice@example.com"

    def test_rejects_a_duplicate_email(self, client):
        register(client)

        response = register(client, email="ALICE@example.com")

        assert response.status_code == 409
        assert response.json()["detail"] == "An account with this email already exists."

    def test_rejects_an_invalid_email(self, client):
        assert register(client, email="not-an-email").status_code == 422

    def test_rejects_a_password_shorter_than_eight_characters(self, client):
        assert register(client, password="short").status_code == 422

    def test_configured_admin_email_registers_as_admin(self, client):
        assert register(client, email=ADMIN_EMAIL).json()["is_admin"] is True


def login(client, email="alice@example.com", password=PASSWORD):
    return client.post("/api/auth/login", json={"email": email, "password": password})


class TestLogin:
    def test_returns_a_bearer_token_and_the_user(self, client):
        register(client)

        response = login(client, email="ALICE@example.com")

        assert response.status_code == 200
        body = response.json()
        assert body["token_type"] == "bearer"
        assert body["access_token"]
        assert body["user"]["email"] == "alice@example.com"

    def test_rejects_a_wrong_password(self, client):
        register(client)

        response = login(client, password="wrong-password")

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid email or password."

    def test_gives_the_same_answer_for_an_unknown_email(self, client):
        response = login(client, email="nobody@example.com")

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid email or password."
