"""Claude is always faked here. All names and numbers are invented."""

from datetime import date
from decimal import Decimal

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.finance.models import Account, AccountType, Transaction
from apps.imports.models import ImportSourceType
from apps.imports.readers import ai_reader
from apps.imports.readers.base import ReaderError
from apps.imports.readers.statement import read_statement
from apps.users.models import User

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 32


def _statement(**overrides) -> ai_reader.AIStatement:
    data = {
        "document_kind": "bank_statement",
        "bank_name": "Banco Exemplo",
        "holder_name": "Maria Teste da Silva",
        "holder_document": "111.222.333-44",
        "agency": "0001",
        "account_number": "12345-6",
        "period_start": "2026-03-01",
        "period_end": "2026-03-31",
        "opening_balance": "100.00",
        "closing_balance": "60.00",
        "transactions": [
            {"date": "2026-03-10", "description": "Mercado", "amount": "-40.00"}
        ],
    }
    data.update(overrides)
    return ai_reader.AIStatement.model_validate(data)


@pytest.fixture
def claude(monkeypatch, settings):
    """Turns the AI on and lets each test decide what it answers."""
    settings.ANTHROPIC_API_KEY = "test-key"
    answer = {"value": _statement()}

    def fake(raw, media_type):
        if isinstance(answer["value"], Exception):
            raise answer["value"]
        return answer["value"]

    monkeypatch.setattr(ai_reader, "_ask_claude", fake)
    return answer


def test_photo_is_read_and_document_is_masked(claude):
    info, result = read_statement(PNG, "foto.png")

    assert info.source_type == ImportSourceType.AI_DOCUMENT
    assert info.bank_name == "Banco Exemplo"
    assert info.holder_document == "•••.222.333-••"
    assert info.account_suffix == "3456"
    assert result.transactions[0].amount == Decimal("-40.00")
    assert result.period_end == date(2026, 3, 31)


def test_card_invoice_has_no_balance_to_check(claude):
    claude["value"] = _statement(document_kind="credit_card_invoice")

    info, result = read_statement(PNG, "fatura.png")

    assert info.account_type == AccountType.CREDIT_CARD
    assert result.opening_balance is None


@pytest.mark.parametrize(
    "overrides",
    [
        {"document_kind": "other"},
        {"transactions": []},
        {"transactions": [{"date": "2026-03-10", "description": "x", "amount": "NaN"}]},
        {"transactions": [{"date": "2026-03-10", "description": "x", "amount": "abc"}]},
        {
            "transactions": [
                {"date": "2026-03-10", "description": "x", "amount": "1e20"}
            ]
        },
        {"transactions": [{"date": "1900-01-01", "description": "x", "amount": "1"}]},
    ],
)
def test_untrustworthy_answer_rejects_the_whole_file(claude, overrides):
    claude["value"] = _statement(**overrides)

    with pytest.raises(ReaderError):
        read_statement(PNG, "foto.png")


def test_photo_without_ai_is_refused():
    with pytest.raises(ReaderError, match="Ainda não consigo ler fotos"):
        read_statement(PNG, "foto.png")


def test_outage_asks_to_try_later(claude):
    claude["value"] = ai_reader.AIUnavailable()

    with pytest.raises(ReaderError, match="Tente de novo"):
        read_statement(PNG, "foto.png")


def test_ofx_and_csv_never_go_to_the_ai(claude):
    claude["value"] = AssertionError("should not be called")

    info, _ = read_statement(
        b"date,description,amount\n2026-03-02,Mercado,-5.00\n", "a.csv"
    )

    assert info.source_type == ImportSourceType.CSV


def test_upload_of_a_photo_stores_what_was_read(db, claude):
    user = User.objects.create_user(
        email="user@nexa.com", password="12345678", full_name="Maria Silva"
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(
        "/api/v1/imports",
        {"file": SimpleUploadedFile("foto.png", PNG)},
        format="multipart",
    )

    assert response.status_code == 201
    body = response.json()
    assert body["bank_name"] == "Banco Exemplo"
    assert body["holder_matches_user"] is True
    assert body["needs_review"] is False
    assert Account.objects.get(user=user).name == "Banco Exemplo final 3456"
    assert Transaction.objects.filter(user=user).count() == 1


def test_client_cannot_ask_for_the_ai_source_type(db):
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    account = Account.objects.create(
        user=user, name="Conta", institution="Banco", role="PF", type="CHECKING"
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(
        "/api/v1/imports",
        {
            "account_id": str(account.id),
            "source_type": ImportSourceType.AI_DOCUMENT,
            "file": SimpleUploadedFile("a.png", PNG),
        },
        format="multipart",
    )

    assert response.status_code == 400


def test_formats_follow_the_server_configuration(db, settings):
    client = APIClient()
    client.force_authenticate(
        user=User.objects.create_user(email="user@nexa.com", password="12345678")
    )

    without = client.get("/api/v1/imports/formats").json()
    settings.ANTHROPIC_API_KEY = "test-key"
    with_ai = client.get("/api/v1/imports/formats").json()

    assert ".png" not in without["extensions"]
    assert ".png" in with_ai["extensions"]
    assert with_ai["uses_ai"] is True
