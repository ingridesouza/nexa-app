from datetime import date
from decimal import Decimal

import pytest

from apps.imports.readers.base import ReaderError
from apps.imports.readers.nubank_fatura import parse_nubank_fatura_text

SAMPLE_TEXT = """Olá, Fulano.
Esta é a sua fatura de dezembro, no valor de
R$ 100,00
Data de vencimento: 02 DEZ 2026
Período vigente: 26 OUT a 25 NOV
RESUMO DA FATURA ATUAL
Fatura anterior R$ 20,00
Pagamento recebido −R$ 20,00
Total de compras de todos os cartões, 26 OUT a 25 NOV R$ 100,00
Total a pagar R$ 100,00
TRANSAÇÕES DE 26 OUT A 25 NOV
Fulano da Silva R$ 100,00
26 OUT •••• 1234 Mercado Teste R$ 60,00
01 NOV •••• 1234 Farmacia Teste R$ 40,00
Pagamentos -R$ 20,00
28 OUT Pagamento em 28 OUT −R$ 20,00
"""


def test_reconciles_balance():
    result = parse_nubank_fatura_text(SAMPLE_TEXT)

    assert result.opening_balance == Decimal("-20.00")
    assert result.closing_balance == Decimal("-100.00")
    total = sum(t.amount for t in result.transactions)
    assert result.opening_balance + total == result.closing_balance


def test_purchases_are_negative_payments_are_positive():
    result = parse_nubank_fatura_text(SAMPLE_TEXT)

    purchase = [t for t in result.transactions if "Mercado Teste" in t.description][0]
    assert purchase.amount == Decimal("-60.00")
    assert purchase.occurred_at == date(2026, 10, 26)

    payment = [
        t for t in result.transactions if t.description == "Pagamento da fatura"
    ][0]
    assert payment.amount == Decimal("20.00")
    assert payment.occurred_at == date(2026, 10, 28)


def test_raises_without_due_date():
    with pytest.raises(ReaderError):
        parse_nubank_fatura_text("Nada aqui.\n")
