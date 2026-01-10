import pytest
from rest_framework.test import APIClient

from apps.finance.models import Category, CategoryKind
from apps.users.models import User


@pytest.mark.django_db

def test_list_categories_returns_defaults_and_user():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    other = User.objects.create_user(email="other@nexa.com", password="12345678")
    Category.objects.create(
        name="Alimentacao",
        kind=CategoryKind.EXPENSE,
        is_default=True,
        user=None,
    )
    Category.objects.create(
        name="Minhas",
        kind=CategoryKind.EXPENSE,
        is_default=False,
        user=user,
    )
    Category.objects.create(
        name="Outra",
        kind=CategoryKind.EXPENSE,
        is_default=False,
        user=other,
    )

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.get("/api/v1/categories")

    assert response.status_code == 200
    names = {item["name"] for item in response.json()}
    assert names == {"Alimentacao", "Minhas"}


@pytest.mark.django_db

def test_default_category_cannot_be_updated_or_deleted():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    category = Category.objects.create(
        name="Alimentacao",
        kind=CategoryKind.EXPENSE,
        is_default=True,
        user=None,
    )

    client = APIClient()
    client.force_authenticate(user=user)
    response = client.patch(
        f"/api/v1/categories/{category.id}",
        {"name": "Teste"},
        format="json",
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "Essa categoria nao pode ser alterada."

    response = client.delete(f"/api/v1/categories/{category.id}")
    assert response.status_code == 400
    assert response.json()["detail"] == "Essa categoria nao pode ser removida."
