from datetime import date
from decimal import Decimal

import pytest

from apps.imports.readers.base import ReaderError
from apps.imports.readers.itau_extrato import parse_itau_extrato_text

SAMPLE_TEXT = """FULANO DA SILVA
CPF: 11122233344 agência: 1234 conta: 0005678-9
Saldo em conta
R$ 150,00
Limite da Conta utilizado Limite da Conta disponível Limite da Conta total*
R$ 0,00 R$ 500,00 R$ 500,00
Extrato conta corrente
Período de visualização: 01/11/2026 até 02/11/2026 Emitido em: 03/11/2026 10:00:00
Lançamentos futuros
Saídas futuras
Data Lançamentos Descrição Valor(R$) Saldo (R$)
05/12/2026 DÉBITO AUTOMÁTICO DA CLARO CELULAR -50,00
Lançamentos
Data Lançamentos Descrição Valor(R$) Saldo (R$)
02/11/2026 150,00
02/11/2026 PIX RECEBIDO CLIENTE TESTE 100,00
01/11/2026 100,00
01/11/2026 PAGAMENTO DE PIX QR CODE MERCADO -30,00
TESTE
01/11/2026 PIX ENVIADO FORNECEDOR TESTE -20,00
"""


def test_reconciles_balance():
    result = parse_itau_extrato_text(SAMPLE_TEXT)

    assert result.closing_balance == Decimal("150.00")
    total = sum(t.amount for t in result.transactions)
    assert result.opening_balance + total == result.closing_balance


def test_ignores_future_entries():
    result = parse_itau_extrato_text(SAMPLE_TEXT)

    assert not any("CLARO" in t.description for t in result.transactions)


def test_balance_only_rows_are_not_transactions():
    result = parse_itau_extrato_text(SAMPLE_TEXT)

    assert len(result.transactions) == 3


def test_continuation_line_is_appended():
    result = parse_itau_extrato_text(SAMPLE_TEXT)

    merchant = [t for t in result.transactions if "MERCADO" in t.description][0]
    assert "TESTE" in merchant.description
    assert merchant.occurred_at == date(2026, 11, 1)
    assert merchant.amount == Decimal("-30.00")


def test_raises_when_no_transactions_found():
    with pytest.raises(ReaderError):
        parse_itau_extrato_text("Nada aqui.\n")
