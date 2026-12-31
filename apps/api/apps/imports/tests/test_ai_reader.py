"""The AI service is always faked here. All names and numbers are invented."""

from datetime import date
from decimal import Decimal

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework.test import APIClient

from apps.core import ai
from apps.finance.models import Account, AccountType, Transaction
from apps.imports.models import ImportSourceType
from apps.imports.readers import ai_reader
from apps.imports.readers.base import ReaderError, ReceiptFound
from apps.imports.readers.statement import read_statement
from apps.users.models import User

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 32
CLAUDE = ai.Provider("anthropic", "modelo", "test-key")
DEEPSEEK = ai.Provider("deepseek", "modelo", "test-key")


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

    def fake(provider, block, categories):
        answer["block"] = block
        if isinstance(answer["value"], Exception):
            raise answer["value"]
        return answer["value"]

    monkeypatch.setattr(ai_reader, "_ask", fake)
    return answer


def test_photo_is_read_and_document_is_masked(claude):
    info, result = read_statement(PNG, "foto.png", CLAUDE)

    assert info.source_type == ImportSourceType.AI_DOCUMENT
    assert info.bank_name == "Banco Exemplo"
    assert info.holder_document == "•••.222.333-••"
    assert info.account_suffix == "3456"
    assert result.transactions[0].amount == Decimal("-40.00")
    assert result.period_end == date(2026, 3, 31)


def test_card_invoice_has_no_balance_to_check(claude):
    claude["value"] = _statement(document_kind="credit_card_invoice")

    info, result = read_statement(PNG, "fatura.png", CLAUDE)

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
        read_statement(PNG, "foto.png", CLAUDE)


def test_photo_without_ai_is_refused():
    with pytest.raises(ReaderError, match="Não consigo ler fotos"):
        read_statement(PNG, "foto.png")


def test_outage_asks_to_try_later(claude):
    claude["value"] = ai_reader.AIUnavailable()

    with pytest.raises(ReaderError, match="Tente de novo"):
        read_statement(PNG, "foto.png", CLAUDE)


def test_ofx_and_csv_never_go_to_the_ai(claude):
    claude["value"] = AssertionError("should not be called")

    info, _ = read_statement(
        b"date,description,amount\n2026-03-02,Mercado,-5.00\n", "a.csv", CLAUDE
    )

    assert info.source_type == ImportSourceType.CSV


def test_upload_of_a_photo_stores_what_was_read(db, claude):
    user = User.objects.create_user(
        email="user@nexa.com",
        password="12345678",
        full_name="Maria Silva",
        assistant_consent_at=timezone.now(),
        assistant_consent_provider="anthropic",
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


def test_formats_follow_the_key_and_the_permission(db, settings):
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)

    settings.ANTHROPIC_API_KEY = "test-key"
    without = client.get("/api/v1/imports/formats").json()
    user.assistant_consent_at = timezone.now()
    user.assistant_consent_provider = "anthropic"
    user.save()
    with_ai = client.get("/api/v1/imports/formats").json()

    assert ".png" not in without["extensions"]
    assert ".png" in with_ai["extensions"]
    assert with_ai["uses_ai"] is True


def test_receipt_is_something_to_record_not_a_statement(claude):
    claude["value"] = _statement(document_kind="receipt")

    with pytest.raises(ReceiptFound) as found:
        read_statement(PNG, "comprovante.png", CLAUDE)

    assert found.value.transactions[0].amount == Decimal("-40.00")


def test_unknown_pdf_is_sent_as_text_without_documents(claude, monkeypatch):
    printed = "Banco Exemplo\nCPF: 111.222.333-44\nConta: 12345-6\n10/03 Mercado 40,00"
    monkeypatch.setattr(ai_reader, "extract_pdf_text", lambda raw: printed)
    monkeypatch.setattr(ai_reader, "_check_pdf", lambda raw: None)
    monkeypatch.setattr(
        "apps.imports.readers.identify.extract_pdf_text", lambda raw: printed
    )
    claude["value"] = _statement(holder_document="", account_number="[oculto]")

    info, _ = read_statement(b"%PDF-1.4", "extrato.pdf", DEEPSEEK)

    sent = claude["block"]["text"]
    assert "111.222.333-44" not in sent
    assert "12345-6" not in sent
    assert "Mercado 40,00" in sent
    assert info.account_suffix == "3456"


def test_nothing_is_sent_without_the_users_permission(db, claude, settings):
    claude["value"] = AssertionError("should not be called")
    user = User.objects.create_user(email="no@nexa.com", password="12345678")

    assert ai.allowed_provider(user) is None
    # Permission given to another company does not carry over.
    user.assistant_consent_at = timezone.now()
    user.assistant_consent_provider = "deepseek"
    assert ai.allowed_provider(user) is None
