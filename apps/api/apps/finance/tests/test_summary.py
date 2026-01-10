from datetime import datetime

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.finance.models import CategoryKind, Transaction
from apps.users.models import User


@pytest.mark.django_db

def test_month_summary_totals():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")

    Transaction.objects.create(
        user=user,
        kind=CategoryKind.INCOME,
        amount="2500.00",
        occurred_at=timezone.make_aware(datetime(2024, 2, 5, 9, 0, 0)),
    )
    Transaction.objects.create(
        user=user,
        kind=CategoryKind.EXPENSE,
        amount="500.00",
        occurred_at=timezone.make_aware(datetime(2024, 2, 10, 9, 0, 0)),
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/summary/month?start=2024-02-01&end=2024-02-28")
    assert response.status_code == 200
    assert response.json() == {
        "income_total": "2500.00",
        "expense_total": "500.00",
        "net_total": "2000.00",
    }
