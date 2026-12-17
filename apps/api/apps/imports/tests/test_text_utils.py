from datetime import date
from decimal import Decimal

from apps.imports.readers.text_utils import (
    find_trailing_amount,
    parse_brl_amount,
    parse_day_month_year,
)


def test_parse_brl_amount_plain():
    assert parse_brl_amount("1.234,56") == Decimal("1234.56")


def test_parse_brl_amount_negative_hyphen():
    assert parse_brl_amount("-80,00") == Decimal("-80.00")


def test_parse_brl_amount_negative_unicode_minus():
    assert parse_brl_amount("−R$ 10,00") == Decimal("-10.00")


def test_parse_brl_amount_with_currency_symbol():
    assert parse_brl_amount("R$ 46,98") == Decimal("46.98")


def test_parse_brl_amount_without_thousands_separator():
    # Regression: a number >= 1000 with no grouping dots must be read in
    # full, never truncated by matching mid-run of the digits.
    assert parse_brl_amount("1234,56") == Decimal("1234.56")


def test_find_trailing_amount_without_thousands_separator_reads_full_value():
    rest, amount = find_trailing_amount("Salario 1234,56")
    assert rest == "Salario"
    assert amount == Decimal("1234.56")


def test_find_trailing_amount_basic():
    rest, amount = find_trailing_amount("Compra no debito DO NORDESTE 5,00")
    assert rest == "Compra no debito DO NORDESTE"
    assert amount == Decimal("5.00")


def test_find_trailing_amount_strips_currency_symbol_from_rest():
    rest, amount = find_trailing_amount("Hna*Oboticario - Parcela 2/4 R$ 77,41")
    assert rest == "Hna*Oboticario - Parcela 2/4"
    assert amount == Decimal("77.41")


def test_find_trailing_amount_does_not_mistake_dash_separator_for_sign():
    # Regression: a bare "- " right before the amount is a dash separator
    # in the statement text (e.g. between a masked document id and the
    # value), not a negative sign - the sign only comes from the day's
    # "Total de entradas/saidas" section, tracked by the caller.
    rest, amount = find_trailing_amount(
        "Transferencia enviada pelo Pix LUCINEIDE SOUZA - •••.404.055-•• - 237,50"
    )
    assert amount == Decimal("237.50")


def test_find_trailing_amount_unicode_minus_with_currency():
    rest, amount = find_trailing_amount("Pagamento em 31 OUT −R$ 10,00")
    assert rest == "Pagamento em 31 OUT"
    assert amount == Decimal("-10.00")


def test_find_trailing_amount_returns_none_without_amount():
    assert find_trailing_amount("Agencia: 1 Conta: 100000056-0") is None


def test_parse_day_month_year():
    assert parse_day_month_year("05", "NOV", "2026") == date(2026, 11, 5)
