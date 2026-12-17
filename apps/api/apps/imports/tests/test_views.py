import io

import pytest
from rest_framework.test import APIClient

from apps.finance.models import Account, AccountRole, AccountType, Transaction
from apps.imports.models import Import, ImportSourceType, ImportStatus
from apps.users.models import User

CSV_SAMPLE = (
    b"date,description,amount\n"
    b"2026-01-05,Salario,1000.00\n"
    b"2026-01-06,Mercado,-150.50\n"
)


def _account(user):
    return Account.objects.create(
        user=user,
        name="Conta",
        institution="Nubank",
        role=AccountRole.PF,
        type=AccountType.CHECKING,
    )


def _upload(client, account_id, content=CSV_SAMPLE, source_type=ImportSourceType.CSV):
    return client.post(
        "/api/v1/imports",
        {
            "account_id": str(account_id),
            "source_type": source_type,
            "file": io.BytesIO(content),
        },
        format="multipart",
    )


@pytest.mark.django_db
def test_upload_csv_creates_import_and_transactions():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    account = _account(user)
    client = APIClient()
    client.force_authenticate(user=user)

    response = _upload(client, account.id)

    assert response.status_code == 201
    payload = response.json()
    assert payload["status"] == "DONE"
    assert payload["new_count"] == 2
    assert Transaction.objects.filter(account=account).count() == 2


@pytest.mark.django_db
def test_upload_rejects_account_from_another_user():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    other = User.objects.create_user(email="other@nexa.com", password="12345678")
    other_account = _account(other)
    client = APIClient()
    client.force_authenticate(user=user)

    response = _upload(client, other_account.id)

    assert response.status_code == 400
    assert "account_id" in response.json()


@pytest.mark.django_db
def test_reuploading_same_file_returns_friendly_error():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    account = _account(user)
    client = APIClient()
    client.force_authenticate(user=user)
    _upload(client, account.id)

    response = _upload(client, account.id)

    assert response.status_code == 400
    assert "file" in response.json()


@pytest.mark.django_db
def test_list_imports_only_returns_own():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    other = User.objects.create_user(email="other@nexa.com", password="12345678")
    account = _account(user)
    other_account = _account(other)
    client = APIClient()
    client.force_authenticate(user=user)
    _upload(client, account.id)

    other_client = APIClient()
    other_client.force_authenticate(user=other)
    _upload(other_client, other_account.id, content=CSV_SAMPLE + b"")

    response = client.get("/api/v1/imports")

    assert response.status_code == 200
    assert len(response.json()) == 1


@pytest.mark.django_db
def test_import_detail_and_transactions_listing():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    account = _account(user)
    client = APIClient()
    client.force_authenticate(user=user)
    created = _upload(client, account.id).json()
    import_id = created["id"]

    detail = client.get(f"/api/v1/imports/{import_id}")
    assert detail.status_code == 200
    assert detail.json()["id"] == import_id

    transactions = client.get(f"/api/v1/imports/{import_id}/transactions")
    assert transactions.status_code == 200
    assert len(transactions.json()) == 2


@pytest.mark.django_db
def test_cannot_see_another_users_import():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    other = User.objects.create_user(email="other@nexa.com", password="12345678")
    other_account = _account(other)
    other_client = APIClient()
    other_client.force_authenticate(user=other)
    created = _upload(other_client, other_account.id).json()

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.get(f"/api/v1/imports/{created['id']}")

    assert response.status_code == 404


@pytest.mark.django_db
def test_invalid_file_returns_failed_status_not_server_error():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    account = _account(user)
    client = APIClient()
    client.force_authenticate(user=user)

    response = _upload(client, account.id, content=b"not,a,valid,csv\n")

    assert response.status_code == 201
    payload = response.json()
    assert payload["status"] == ImportStatus.FAILED
    assert payload["error_message"]
    assert not Import.objects.get(id=payload["id"]).error_message == ""
