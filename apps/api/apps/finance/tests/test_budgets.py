from datetime import datetime

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.finance.models import Budget, Category, CategoryKind, Transaction
from apps.users.models import User


@pytest.mark.django_db

def test_upsert_budget_creates_and_updates():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    category = Category.objects.create(
        name="Alimentacao",
        kind=CategoryKind.EXPENSE,
        is_default=True,
        user=None,
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(
        "/api/v1/budgets",
        {
            "category_id": str(category.id),
            "month": "2024-02",
            "limit_amount": "200.00",
        },
        format="json",
    )
    assert response.status_code == 201
    assert Budget.objects.count() == 1

    response = client.post(
        "/api/v1/budgets",
        {
            "category_id": str(category.id),
            "month": "2024-02",
            "limit_amount": "250.00",
        },
        format="json",
    )
    assert response.status_code == 201
    assert Budget.objects.count() == 1
    assert Budget.objects.first().limit_amount == 250


@pytest.mark.django_db

def test_budget_progress_percent_used():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    category = Category.objects.create(
        name="Alimentacao",
        kind=CategoryKind.EXPENSE,
        is_default=True,
        user=None,
    )

    Budget.objects.create(
        user=user,
        category=category,
        month=datetime(2024, 2, 1).date(),
        limit_amount="200.00",
    )
    Transaction.objects.create(
        user=user,
        kind=CategoryKind.EXPENSE,
        amount="50.00",
        category=category,
        occurred_at=timezone.make_aware(datetime(2024, 2, 10, 9, 0, 0)),
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/budgets/progress?month=2024-02")
    assert response.status_code == 200
    payload = response.json()
    assert payload["month"] == "2024-02"
    assert payload["categories"][0]["percent_used"] == 25
