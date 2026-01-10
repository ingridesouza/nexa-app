from datetime import datetime

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.finance.models import Budget, Category, CategoryKind, Transaction
from apps.users.models import User


@pytest.mark.django_db

def test_decision_exceeds_category_budget():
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
        month=datetime(2024, 3, 1).date(),
        limit_amount="100.00",
    )
    Transaction.objects.create(
        user=user,
        kind=CategoryKind.EXPENSE,
        amount="80.00",
        category=category,
        occurred_at=timezone.make_aware(datetime(2024, 3, 5, 9, 0, 0)),
    )

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.post(
        "/api/v1/decision/check",
        {"amount": "30.00", "month": "2024-03", "category_id": str(category.id)},
        format="json",
    )

    assert response.status_code == 200
    assert response.json()["can_spend"] is False


@pytest.mark.django_db

def test_decision_exceeds_general_budget():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    Budget.objects.create(
        user=user,
        category=None,
        month=datetime(2024, 4, 1).date(),
        limit_amount="100.00",
    )
    Transaction.objects.create(
        user=user,
        kind=CategoryKind.EXPENSE,
        amount="90.00",
        occurred_at=timezone.make_aware(datetime(2024, 4, 5, 9, 0, 0)),
    )

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.post(
        "/api/v1/decision/check",
        {"amount": "20.00", "month": "2024-04"},
        format="json",
    )

    assert response.status_code == 200
    assert response.json()["can_spend"] is False
