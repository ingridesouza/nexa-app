import pytest
from rest_framework.test import APIClient

from apps.users.models import User


def _create_user():
    return User.objects.create_user(email="user@nexa.com", password="12345678")


@pytest.mark.django_db
def test_login_sets_httponly_cookies():
    _create_user()
    client = APIClient()

    response = client.post(
        "/api/v1/auth/login",
        {"email": "user@nexa.com", "password": "12345678"},
        format="json",
    )

    assert response.status_code == 200
    assert response.cookies["nexa_access"].value
    assert response.cookies["nexa_access"]["httponly"]
    assert response.cookies["nexa_refresh"].value
    assert response.cookies["nexa_refresh"]["httponly"]
    # native clients keep using the body, unchanged
    assert "access" in response.json()
    assert "refresh" in response.json()


@pytest.mark.django_db
def test_cookie_auth_allows_safe_request_without_csrf_token():
    _create_user()
    client = APIClient(enforce_csrf_checks=True)
    client.post(
        "/api/v1/auth/login",
        {"email": "user@nexa.com", "password": "12345678"},
        format="json",
    )

    response = client.get("/api/v1/me")

    assert response.status_code == 200
    assert response.json()["email"] == "user@nexa.com"


@pytest.mark.django_db
def test_cookie_auth_rejects_mutation_without_csrf_token():
    _create_user()
    client = APIClient(enforce_csrf_checks=True)
    client.post(
        "/api/v1/auth/login",
        {"email": "user@nexa.com", "password": "12345678"},
        format="json",
    )

    response = client.patch("/api/v1/me", {"nickname": "Nova"}, format="json")

    assert response.status_code == 403


@pytest.mark.django_db
def test_cookie_auth_accepts_mutation_with_matching_csrf_token():
    _create_user()
    client = APIClient(enforce_csrf_checks=True)
    client.post(
        "/api/v1/auth/login",
        {"email": "user@nexa.com", "password": "12345678"},
        format="json",
    )

    csrf_token = client.get("/api/v1/auth/csrf").json()["csrfToken"]
    response = client.patch(
        "/api/v1/me",
        {"nickname": "Nova"},
        format="json",
        HTTP_X_CSRFTOKEN=csrf_token,
    )

    assert response.status_code == 200
    assert response.json()["nickname"] == "Nova"


@pytest.mark.django_db
def test_refresh_endpoint_works_from_cookie_alone():
    _create_user()
    client = APIClient()
    client.post(
        "/api/v1/auth/login",
        {"email": "user@nexa.com", "password": "12345678"},
        format="json",
    )

    response = client.post("/api/v1/auth/refresh", {}, format="json")

    assert response.status_code == 200
    assert "access" in response.json()
    assert response.cookies["nexa_access"].value


@pytest.mark.django_db
def test_refresh_endpoint_without_any_token_is_unauthorized():
    client = APIClient()

    response = client.post("/api/v1/auth/refresh", {}, format="json")

    assert response.status_code == 401


@pytest.mark.django_db
def test_logout_clears_cookies():
    _create_user()
    client = APIClient()
    client.post(
        "/api/v1/auth/login",
        {"email": "user@nexa.com", "password": "12345678"},
        format="json",
    )

    response = client.post("/api/v1/auth/logout")

    assert response.status_code == 204
    assert response.cookies["nexa_access"].value == ""
    assert response.cookies["nexa_refresh"].value == ""


@pytest.mark.django_db
def test_header_auth_still_works_unchanged():
    user = _create_user()
    from rest_framework_simplejwt.tokens import RefreshToken

    access = str(RefreshToken.for_user(user).access_token)
    client = APIClient()

    response = client.get("/api/v1/me", HTTP_AUTHORIZATION=f"Bearer {access}")

    assert response.status_code == 200


@pytest.mark.django_db
def test_an_expired_cookie_does_not_block_getting_in_again():
    client = APIClient(enforce_csrf_checks=True)
    client.cookies["nexa_access"] = "expired"

    assert client.get("/api/v1/auth/csrf").status_code == 200
    response = client.post(
        "/api/v1/auth/register",
        {"email": "nova@nexa.com", "password": "Senha-forte-123", "full_name": "Nova"},
        format="json",
    )
    assert response.status_code == 201
