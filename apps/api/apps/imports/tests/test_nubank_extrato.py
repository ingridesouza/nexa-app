from datetime import date
from decimal import Decimal

import pytest

from apps.imports.readers.base import ReaderError
from apps.imports.readers.nubank_extrato import parse_nubank_extrato_text

# Mirrors the real Nubank extrato layout, including the font-encoding
# corruption that mangles accented characters into U+FFFD, and a dash
# separator right before an amount (regression: must not be read as a
# negative sign - only the day's "Total de entradas/sa�das" line sets
# the sign for that section).
SAMPLE_TEXT = """Fulano da Silva
CPF ���.111.222-�� Ag�ncia 0001 Conta
11112222-3
01 DE NOVEMBRO DE 2026 a 02 DE NOVEMBRO DE 2026 VALORES EM R$
Saldo inicial 1.000,00
Rendimento l�quido +0,00
Saldo final do per�odo
R$ 1.050,00 Total de entradas +200,00
Total de sa�das -150,00
Saldo final do per�odo 1.050,00
Movimenta��es
01 NOV 2026 Total de sa�das - 100,00
Transfer�ncia enviada pelo Pix FORNECEDOR LTDA - ���.333.444-�� - 70,00
BANCO TESTE (0001) Ag�ncia: 1 Conta: 1
Compra no d�bito MERCADO TESTE 30,00
02 NOV 2026 Total de entradas + 200,00
Transfer�ncia recebida pelo Pix CLIENTE TESTE - ���.555.666-�� - 200,00
BANCO TESTE (0001) Ag�ncia: 1 Conta: 2
Total de sa�das - 50,00
Transfer�ncia enviada pelo Pix OUTRO FORNECEDOR - ���.777.888-�� - 50,00
Tem alguma d�vida? Mande uma mensagem para nosso time de atendimento.
Extrato gerado dia 03 de novembro de 2026 �s 10:00 1 de 1
"""


def test_reconciles_balance():
    result = parse_nubank_extrato_text(SAMPLE_TEXT)

    assert result.opening_balance == Decimal("1000.00")
    assert result.closing_balance == Decimal("1050.00")
    total = sum(t.amount for t in result.transactions)
    assert result.opening_balance + total == result.closing_balance


def test_sign_comes_from_day_section_not_from_dash_separator():
    result = parse_nubank_extrato_text(SAMPLE_TEXT)

    enviada = [t for t in result.transactions if "FORNECEDOR LTDA" in t.description][0]
    assert enviada.amount == Decimal("-70.00")

    recebida = [t for t in result.transactions if "CLIENTE TESTE" in t.description][0]
    assert recebida.amount == Decimal("200.00")

    segunda_saida = [
        t for t in result.transactions if "OUTRO FORNECEDOR" in t.description
    ][0]
    assert segunda_saida.amount == Decimal("-50.00")


def test_dates_and_period():
    result = parse_nubank_extrato_text(SAMPLE_TEXT)

    dates = {t.occurred_at for t in result.transactions}
    assert dates == {date(2026, 11, 1), date(2026, 11, 2)}
    assert result.period_start == date(2026, 11, 1)
    assert result.period_end == date(2026, 11, 2)


def test_continuation_lines_are_appended_to_description():
    result = parse_nubank_extrato_text(SAMPLE_TEXT)

    enviada = [t for t in result.transactions if "FORNECEDOR LTDA" in t.description][0]
    assert "BANCO TESTE" in enviada.description


def test_raises_when_no_transactions_found():
    with pytest.raises(ReaderError):
        parse_nubank_extrato_text("Nada aqui.\n")
