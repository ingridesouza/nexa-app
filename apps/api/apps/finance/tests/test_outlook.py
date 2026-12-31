from datetime import date, datetime
from decimal import Decimal

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.finance.categorize import Categorizer
from apps.finance.models import (
    Account,
    AccountType,
    Category,
    CategoryKind,
    Transaction,
    TransactionNature,
)
from apps.finance.outlook import pace
from apps.finance.text import describe, installment, place_key
from apps.imports.services import _mark_card_payments
from apps.users.models import User


@pytest.fixture
def user(db):
    call_command("seed_categories")
    return User.objects.create_user("ana@example.com", "Senha-forte-123")


def client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def add(user, day, amount, note, kind=CategoryKind.EXPENSE):
    return Transaction.objects.create(
        user=user,
        kind=kind,
        amount=Decimal(amount),
        note=note,
        original_description=note,
        occurred_at=timezone.make_aware(datetime.fromisoformat(day)),
    )


@pytest.mark.parametrize(
    "description, category",
    [
        ("Supermercado Bom Preço", "Alimentação"),
        ("UBER *TRIP 1234", "Transporte"),
        ("Drogaria São Paulo", "Saúde"),
        ("Netflix.com", "Lazer"),
        ("MERCADO PAGO *LOJA", None),
        ("PIX enviado Fulano", None),
    ],
)
def test_common_places_get_a_category(user, description, category):
    guessed = Categorizer(user).guess(description, CategoryKind.EXPENSE)
    assert (guessed.name if guessed else None) == category


def test_installments_are_read_and_do_not_split_the_place():
    assert installment("Loja Sol - Parcela 2/10") == (2, 10)
    assert installment("Pedido 2/10") is None
    assert place_key("Loja Sol - Parcela 2/10") == place_key("Loja Sol - Parcela 3/10")


def test_correction_applies_to_the_same_place_and_is_learned(user):
    first = add(user, "2026-01-05", "30.00", "Quitanda Lua 01")
    second = add(user, "2026-02-05", "35.00", "Quitanda Lua 02")
    food = Category.objects.get(name="Alimentação")

    response = client_for(user).post(
        reverse("transaction-category", args=[first.id]),
        {"category": str(food.id), "apply_to_similar": True},
        format="json",
    )

    assert response.json() == {"updated": 2}
    second.refresh_from_db()
    assert second.category == food
    assert Categorizer(user).guess("Quitanda Lua 99", CategoryKind.EXPENSE) == food


def test_others_cannot_change_a_movement(user):
    row = add(user, "2026-01-05", "30.00", "Quitanda")
    other = User.objects.create_user("bia@example.com", "Senha-forte-123")
    food = Category.objects.get(name="Alimentação")

    response = client_for(other).post(
        reverse("transaction-category", args=[row.id]),
        {"category": str(food.id)},
        format="json",
    )

    assert response.status_code == 404


def test_next_month_and_alerts(user):
    user.monthly_income = Decimal("3000.00")
    user.save()
    add(user, "2026-01-10", "40.00", "Streaming Sol")
    add(user, "2026-02-10", "45.00", "Streaming Sol")
    add(user, "2026-02-03", "100.00", "Loja Mar - Parcela 2/5")
    add(user, "2026-02-12", "25.00", "Cantina")
    add(user, "2026-02-12", "25.00", "Cantina")

    data = client_for(user).get(reverse("summary-insights")).json()

    assert data["installments"] == [
        {"name": "Loja Mar", "amount": "100.00", "current": 2, "total": 5}
    ]
    assert data["upcoming"]["month"] == "2026-03"
    assert data["upcoming"]["installments_total"] == "100.00"
    assert {a["type"] for a in data["alerts"]} == {"duplicate", "increase"}
    assert data["weeks"][0]["spent"] == "100.00"


def test_imported_statement_arrives_categorized(user):
    content = b"date,description,amount\n2026-03-09,Mercado Modelo,-350.45\n"

    response = client_for(user).post(
        reverse("imports"),
        {"file": SimpleUploadedFile("extrato.csv", content, "text/csv")},
        format="multipart",
    )

    assert response.status_code == 201
    assert Transaction.objects.get(user=user).category.name == "Alimentação"


def test_paying_the_card_bill_is_not_income(user):
    card = Account.objects.create(
        user=user, name="Cartão", type=AccountType.CREDIT_CARD
    )
    payment = add(
        user, "2026-03-05", "500.00", "Pagamento da fatura", CategoryKind.INCOME
    )

    _mark_card_payments(card, [payment])

    assert payment.nature == TransactionNature.BILL_PAYMENT


def test_pace_sets_bills_aside_and_says_when_money_ends(user):
    rows = [
        add(user, "2026-03-03", "600.00", "Feira"),
        add(user, "2026-03-10", "400.00", "Cantina"),
    ]
    bills = [{"name": "Aluguel", "amount": "1500.00", "day": 12}]

    result = pace(date(2026, 3, 10), rows, Decimal("3000.00"), bills, [])

    assert result["to_come"] == Decimal("1500.00")
    assert result["next_bill"]["name"] == "Aluguel"
    assert result["left"] == Decimal("500.00")
    assert result["days_left"] == 22
    # 100 a day so far: 500 lasts five more days.
    assert result["runs_out_day"] == 15


def test_pace_needs_movements_and_income(user):
    rows = [add(user, "2026-03-03", "600.00", "Feira")]

    assert pace(date(2026, 3, 10), [], Decimal("3000.00"), [], []) is None
    assert pace(date(2026, 3, 10), rows, None, [], []) is None


@pytest.mark.parametrize(
    "line, title, channel",
    [
        (
            "Transferência enviada pelo Pix - MARIA DA SILVA - •••.111.222-•• - BANCO",
            "Maria da Silva",
            "Pix enviado",
        ),
        ("Compra no débito Mercado Sol", "Mercado Sol", "Débito"),
        ("Pagamento de boleto efetuado ESCOLA LUA", "Escola Lua", "Boleto"),
        ("Pagamento de fatura", "Pagamento de fatura", ""),
    ],
)
def test_bank_lines_become_who_and_how(line, title, channel):
    assert describe(line) == (title, channel)


def test_investing_is_not_spending_and_names_are_tidied(user):
    content = (
        "date,description,amount\n"
        "2026-03-09,Aplicação Fundo - Reserva,-100.00\n"
        "2026-03-10,Compra no débito Drogaria Sol,-20.00\n"
    ).encode()
    client_for(user).post(
        reverse("imports"),
        {"file": SimpleUploadedFile("extrato.csv", content, "text/csv")},
        format="multipart",
    )

    data = client_for(user).get(reverse("summary-insights")).json()

    assert data["expense_total"] == "20.00"
    bought = Transaction.objects.get(note="Drogaria Sol")
    assert bought.category.name == "Saúde"


def test_places_without_category_are_listed_to_be_asked(user):
    add(user, "2026-03-05", "30.00", "Quitanda Lua")
    add(user, "2026-03-06", "20.00", "Quitanda Lua")
    add(user, "2026-03-07", "10.00", "Feira")

    data = client_for(user).get(reverse("summary-insights")).json()

    assert [(g["name"], g["count"], g["total"]) for g in data["to_review"]] == [
        ("Quitanda Lua", 2, "50.00"),
        ("Feira", 1, "10.00"),
    ]
