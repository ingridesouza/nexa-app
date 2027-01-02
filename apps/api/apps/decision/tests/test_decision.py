from datetime import datetime
from decimal import Decimal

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


@pytest.mark.django_db
def test_without_a_limit_the_answer_comes_from_what_is_free():
    user = User.objects.create_user(email="free@nexa.com", password="12345678")
    user.monthly_income = Decimal("1000.00")
    user.save()
    Transaction.objects.create(
        user=user,
        kind=CategoryKind.EXPENSE,
        amount="700.00",
        occurred_at=timezone.now(),
    )
    client = APIClient()
    client.force_authenticate(user=user)

    def ask(amount):
        return client.post(
            "/api/v1/decision/check", {"amount": amount}, format="json"
        ).json()

    assert ask("50.00")["verdict"] == "fits"
    assert ask("200.00")["verdict"] == "tight"
    refused = ask("400.00")
    assert refused["verdict"] == "no"
    assert refused["basis"]["free"] == "300.00"
    assert refused["basis"]["after"] == "-100.00"


@pytest.mark.django_db
def test_without_income_or_limit_no_answer_is_made_up():
    user = User.objects.create_user(email="blank@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)

    body = client.post(
        "/api/v1/decision/check", {"amount": "10.00"}, format="json"
    ).json()

    assert body["verdict"] == "unknown"
    assert body["can_spend"] is False
