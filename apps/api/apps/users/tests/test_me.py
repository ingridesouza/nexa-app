import pytest
from rest_framework.test import APIClient

from apps.users.models import User


@pytest.mark.django_db
def test_get_me_returns_profile_fields():
    user = User.objects.create_user(
        email="user@nexa.com",
        password="12345678",
        full_name="Maria Souza",
        nickname="Mari",
        phone_number="+5511999999999",
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/me")

    assert response.status_code == 200
    payload = response.json()
    assert payload["email"] == "user@nexa.com"
    assert payload["full_name"] == "Maria Souza"
    assert payload["nickname"] == "Mari"
    assert payload["phone_number"] == "+5511999999999"
    assert payload["country"] == "Brasil"
    assert payload["timezone"] == "America/Bahia"


@pytest.mark.django_db
def test_patch_me_updates_profile_fields():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.patch(
        "/api/v1/me",
        {
            "nickname": "Nexa",
            "bio": "Organizando minhas finanças com calma.",
            "phone_number": "(11) 99999-9999",
            "country": "Brasil",
        },
        format="json",
    )

    assert response.status_code == 200
    user.refresh_from_db()
    assert user.nickname == "Nexa"
    assert user.bio == "Organizando minhas finanças com calma."
    assert user.phone_number == "11999999999"
    assert user.country == "Brasil"


@pytest.mark.django_db
def test_patch_me_rejects_long_bio():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.patch(
        "/api/v1/me",
        {"bio": "a" * 241},
        format="json",
    )

    assert response.status_code == 400
    assert response.json()["bio"][0] == "Bio deve ter no maximo 240 caracteres."


@pytest.mark.django_db
def test_patch_me_rejects_long_nickname():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.patch(
        "/api/v1/me",
        {"nickname": "n" * 31},
        format="json",
    )

    assert response.status_code == 400
    assert response.json()["nickname"][0] == "Apelido deve ter no maximo 30 caracteres."


@pytest.mark.django_db
def test_patch_me_saves_briefing_and_marks_it_complete():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.patch(
        "/api/v1/me",
        {
            "monthly_income": "3500.00",
            "financial_goals": ["save", "debt", "save"],
            "reminder_frequency": "weekly",
            "city": "Salvador",
            "complete_briefing": True,
        },
        format="json",
    )

    assert response.status_code == 200
    user.refresh_from_db()
    assert str(user.monthly_income) == "3500.00"
    assert user.financial_goals == ["save", "debt"]
    assert user.reminder_frequency == "weekly"
    assert user.city == "Salvador"
    assert user.briefing_completed_at is not None


@pytest.mark.django_db
def test_patch_me_saves_location_and_language():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.patch(
        "/api/v1/me",
        {"country": "Brasil", "state": "BA", "city": "Salvador", "language": "pt-BR"},
        format="json",
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["state"] == "BA"
    assert payload["language"] == "pt-BR"


@pytest.mark.django_db
@pytest.mark.parametrize("field,value", [("state", "XX"), ("language", "en")])
def test_patch_me_rejects_unknown_state_and_unavailable_language(field, value):
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.patch("/api/v1/me", {field: value}, format="json")

    assert response.status_code == 400
    assert field in response.json()


@pytest.mark.django_db
def test_patch_me_rejects_negative_monthly_income():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.patch(
        "/api/v1/me",
        {"monthly_income": "-100.00"},
        format="json",
    )

    assert response.status_code == 400
    assert response.json()["monthly_income"][0] == "Renda mensal nao pode ser negativa."


@pytest.mark.django_db
def test_patch_me_rejects_invalid_financial_goal():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.patch(
        "/api/v1/me",
        {"financial_goals": ["save", "win_the_lottery"]},
        format="json",
    )

    assert response.status_code == 400
    assert response.json()["financial_goals"]["1"][0] == "Objetivo financeiro invalido."
