import pytest
from rest_framework.test import APIClient

from apps.finance.models import Account, AccountRole, AccountType
from apps.users.models import User


@pytest.mark.django_db
def test_create_account():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(
        "/api/v1/accounts",
        {
            "name": "Conta corrente",
            "institution": "Nubank",
            "role": AccountRole.PF,
            "type": AccountType.CHECKING,
        },
        format="json",
    )

    assert response.status_code == 201
    payload = response.json()
    assert payload["name"] == "Conta corrente"
    assert payload["role"] == "PF"
    assert payload["is_active"] is True


@pytest.mark.django_db
def test_list_accounts_only_returns_own():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    other = User.objects.create_user(email="other@nexa.com", password="12345678")
    Account.objects.create(
        user=user,
        name="Minha conta",
        institution="Itau",
        role=AccountRole.PF,
        type=AccountType.CHECKING,
    )
    Account.objects.create(
        user=other,
        name="Conta alheia",
        institution="Itau",
        role=AccountRole.PF,
        type=AccountType.CHECKING,
    )

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.get("/api/v1/accounts")

    assert response.status_code == 200
    names = {item["name"] for item in response.json()}
    assert names == {"Minha conta"}


@pytest.mark.django_db
def test_create_account_rejects_invalid_role():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(
        "/api/v1/accounts",
        {
            "name": "Conta",
            "institution": "Nubank",
            "role": "XX",
            "type": AccountType.CHECKING,
        },
        format="json",
    )

    assert response.status_code == 400


@pytest.mark.django_db
def test_update_and_delete_account():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    account = Account.objects.create(
        user=user,
        name="Conta",
        institution="Itau",
        role=AccountRole.PF,
        type=AccountType.CHECKING,
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.patch(
        f"/api/v1/accounts/{account.id}",
        {"is_active": False},
        format="json",
    )
    assert response.status_code == 200
    assert response.json()["is_active"] is False

    response = client.delete(f"/api/v1/accounts/{account.id}")
    assert response.status_code == 204
    assert not Account.objects.filter(id=account.id).exists()


@pytest.mark.django_db
def test_cannot_access_other_users_account():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    other = User.objects.create_user(email="other@nexa.com", password="12345678")
    account = Account.objects.create(
        user=other,
        name="Conta alheia",
        institution="Itau",
        role=AccountRole.PF,
        type=AccountType.CHECKING,
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/accounts/{account.id}")

    assert response.status_code == 404
