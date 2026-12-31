from datetime import datetime
from decimal import Decimal

import pytest
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.finance.models import (
    Category,
    CategoryKind,
    Transaction,
    TransactionNature,
)
from apps.users.models import User


def add(user, day, amount, note, kind=CategoryKind.EXPENSE, category=None, **extra):
    return Transaction.objects.create(
        user=user,
        kind=kind,
        amount=Decimal(amount),
        note=note,
        category=category,
        occurred_at=timezone.make_aware(datetime.fromisoformat(day)),
        **extra,
    )


def client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def user(db):
    return User.objects.create_user("ana@example.com", "Senha-forte-123")


def test_opens_on_the_latest_month_with_movements(user):
    market = Category.objects.create(
        user=user, name="Mercado", kind=CategoryKind.EXPENSE
    )
    add(user, "2026-01-05", "100.00", "Mercado Sol 123", category=market)
    add(user, "2026-01-10", "50.00", "Streaming Lua")
    add(user, "2026-02-01", "3000.00", "Salario", kind=CategoryKind.INCOME)
    add(user, "2026-02-05", "300.00", "Mercado Sol 456", category=market)
    add(user, "2026-02-06", "40.00", "Mercado Sol 789", category=market)
    add(user, "2026-02-10", "52.00", "Streaming Lua")
    add(
        user,
        "2026-02-11",
        "900.00",
        "Para a poupanca",
        nature=TransactionNature.TRANSFER,
    )

    data = client_for(user).get(reverse("summary-insights")).json()

    assert data["month"] == "2026-02"
    assert data["months"] == ["2026-02", "2026-01"]
    # The transfer between the user's own accounts is not spending.
    assert data["expense_total"] == "392.00"
    assert data["net_total"] == "2608.00"
    assert data["average_expense"] == "150.00"
    assert data["categories"][0] == {
        "category_id": str(market.id),
        "name": "Mercado",
        "spent": "340.00",
        "count": 2,
        "average": "100.00",
    }
    assert data["places"][0]["count"] == 2
    assert data["recurring"] == [
        {"name": "Streaming Lua", "amount": "52.00", "months": 2, "day": 10}
    ]
    assert data["biggest"]["title"] == "Mercado Sol 456"
    assert data["recent"][0]["date"] == "2026-02-10"
    assert data["series"][-1] == {
        "month": "2026-02",
        "income": "3000.00",
        "expense": "392.00",
    }


def test_month_can_be_chosen_and_others_see_nothing(user):
    add(user, "2026-01-05", "100.00", "Mercado")
    other = User.objects.create_user("bia@example.com", "Senha-forte-123")

    chosen = client_for(user).get(reverse("summary-insights"), {"month": "2025-12"})
    assert chosen.json()["count"] == 0

    empty = client_for(other).get(reverse("summary-insights")).json()
    assert empty["months"] == []
    assert empty["recent"] == []


def test_movements_can_be_listed_by_month(user):
    add(user, "2026-01-05", "100.00", "Mercado")
    add(user, "2026-02-05", "200.00", "Farmacia")

    response = client_for(user).get(reverse("transactions"), {"month": "2026-01"})

    assert [t["note"] for t in response.json()] == ["Mercado"]


def test_requires_login_and_valid_month(db, user):
    assert APIClient().get(reverse("summary-insights")).status_code == 401
    response = client_for(user).get(reverse("summary-insights"), {"month": "abc"})
    assert response.status_code == 400
