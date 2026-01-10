from datetime import datetime

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.finance.models import Category, CategoryKind, Transaction
from apps.users.models import User


@pytest.mark.django_db

def test_create_transaction_and_list_by_period():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    category = Category.objects.create(
        name="Salario",
        kind=CategoryKind.INCOME,
        is_default=True,
        user=None,
    )

    client = APIClient()
    client.force_authenticate(user=user)
    occurred_at = timezone.make_aware(datetime(2024, 1, 15, 10, 0, 0))

    response = client.post(
        "/api/v1/transactions",
        {
            "kind": CategoryKind.INCOME,
            "amount": "1500.00",
            "category": str(category.id),
            "occurred_at": occurred_at.isoformat(),
            "note": "Pagamento",
        },
        format="json",
    )

    assert response.status_code == 201
    assert Transaction.objects.count() == 1

    response = client.get("/api/v1/transactions?start=2024-01-01&end=2024-01-31")
    assert response.status_code == 200
    assert len(response.json()) == 1


@pytest.mark.django_db

def test_amount_must_be_positive():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(
        "/api/v1/transactions",
        {"kind": CategoryKind.EXPENSE, "amount": "0"},
        format="json",
    )

    assert response.status_code == 400
    assert response.json()["amount"][0] == "Informe um valor maior que zero."
