"""All names, documents and account numbers here are invented."""

from datetime import date

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.finance.models import Account, AccountRole, AccountType
from apps.imports.models import Import
from apps.imports.readers.base import ReaderError
from apps.imports.readers.identify import holder_matches, identify, identify_pdf_text
from apps.users.models import User

NUBANK_PF = """Maria Teste da Silva
CPF •••.123.456-•• Agência 0001 Conta
1234567-8
01 DE MARÇO DE 2026 a 31 DE MARÇO DE 2026 VALORES EM R$
Saldo inicial 10,00
Movimentações
"""

NUBANK_PJ = """12.345.678 MARIA TESTE DA SILVA
CNPJ 12.345.678/0001-90 Agência 0001 Conta
7654321-0
VALORES EM R$
Saldo inicial 10,00
"""

ITAU = """MARIA TESTE DA SILVA
CPF: 11122233344 agência: 1234 conta: 0055667-8
Extrato conta corrente
Período de visualização: 01/03/2026 até 31/03/2026 Emitido em: 01/04/2026
"""

INVOICE = """Olá, Maria.
Esta é a sua fatura
Data de vencimento: 10 ABR 2026
03 MAR •••• 4321 Loja Exemplo R$ 10,00
"""

CSV = (
    b"date,description,amount\n2026-03-02,Mercado,-50.00\n2026-03-05,Salario,3000.00\n"
)


def test_reads_bank_and_holder_from_nubank_statement():
    info = identify_pdf_text(NUBANK_PF)

    assert (info.bank_name, info.agency, info.account_suffix) == (
        "Nubank",
        "0001",
        "5678",
    )
    assert info.holder_name == "Maria Teste da Silva"
    assert info.holder_document == "•••.123.456-••"
    assert info.role == AccountRole.PF


def test_company_statement_is_marked_as_pj():
    info = identify_pdf_text(NUBANK_PJ)

    assert info.role == AccountRole.PJ
    assert info.holder_name == "MARIA TESTE DA SILVA"
    assert info.holder_document == "••.•••.•••/0001-90"


def test_full_cpf_is_never_kept():
    info = identify_pdf_text(ITAU)

    assert info.holder_document == "•••.222.333-••"
    assert info.account_suffix == "6678"
    assert (info.period_start, info.period_end) == (
        date(2026, 3, 1),
        date(2026, 3, 31),
    )


def test_recognizes_credit_card_invoice():
    info = identify_pdf_text(INVOICE)

    assert info.account_type == AccountType.CREDIT_CARD
    assert info.account_suffix == "4321"


@pytest.mark.parametrize(
    "text,message",
    [
        ("Informe de Rendimentos Financeiro", "informe de rendimentos"),
        ("Extrato de um banco qualquer", "Ainda não sei ler"),
    ],
)
def test_rejects_what_is_not_a_supported_statement(text, message):
    with pytest.raises(ReaderError, match=message):
        identify_pdf_text(text)


def test_rejects_other_file_formats():
    with pytest.raises(ReaderError, match="Ainda não sei ler"):
        identify(b"\x89PNG\r\n", "foto.png")


@pytest.mark.parametrize(
    "user,holder,expected",
    [
        ("Maria Silva", "MARIA TESTE DA SILVA", True),
        ("Maria Silva", "Joana Silva", False),
        ("Maria Souza", "Maria Teste da Silva", False),
        ("Maria Silva", "Maria", None),
        ("", "Maria Silva", None),
    ],
)
def test_holder_matches(user, holder, expected):
    assert holder_matches(user, holder) is expected


def _upload(client, content, name):
    return client.post(
        "/api/v1/imports",
        {"file": SimpleUploadedFile(name, content)},
        format="multipart",
    )


@pytest.fixture
def client_and_user(db):
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    client = APIClient()
    client.force_authenticate(user=user)
    return client, user


def test_attaching_only_the_file_creates_account_and_movements(client_and_user):
    client, user = client_and_user

    response = _upload(client, CSV, "extrato.csv")

    assert response.status_code == 201
    assert response.json()["new_count"] == 2
    assert response.json()["source_type"] == "CSV"
    assert Account.objects.filter(user=user).count() == 1


def test_same_file_twice_is_refused(client_and_user):
    client, _ = client_and_user
    _upload(client, CSV, "extrato.csv")

    response = _upload(client, CSV, "outro-nome.csv")

    assert response.status_code == 400
    assert Import.objects.count() == 1


def test_unreadable_file_leaves_nothing_behind(client_and_user):
    client, user = client_and_user

    response = _upload(client, b"qualquer coisa", "nota.txt")

    assert response.status_code == 400
    assert "Ainda não sei ler" in response.json()["file"][0]
    assert not Account.objects.filter(user=user).exists()
