from datetime import date
from decimal import Decimal

import pytest

from apps.imports.readers.base import ReaderError
from apps.imports.readers.csv_reader import CSVReader


def test_reads_basic_csv():
    content = (
        b"date,description,amount\n"
        b"2026-11-01,Mercado Bom Preco,-120.50\n"
        b"2026-11-02,Salario,3000.00\n"
    )

    result = CSVReader().read(content)

    assert len(result.transactions) == 2
    first = result.transactions[0]
    assert first.occurred_at == date(2026, 11, 1)
    assert first.description == "Mercado Bom Preco"
    assert first.amount == Decimal("-120.50")
    assert result.period_start == date(2026, 11, 1)
    assert result.period_end == date(2026, 11, 2)


def test_accepts_brazilian_decimal_and_date_format():
    content = b"date,description,amount\n" b'01/11/2026,Farmacia,"-1.234,56"\n'

    result = CSVReader().read(content)

    assert result.transactions[0].amount == Decimal("-1234.56")
    assert result.transactions[0].occurred_at == date(2026, 11, 1)


def test_accepts_columns_in_any_order():
    content = b"amount,date,description\n" b"50.00,2026-11-05,Reembolso\n"

    result = CSVReader().read(content)

    assert result.transactions[0].description == "Reembolso"
    assert result.transactions[0].amount == Decimal("50.00")


def test_raises_on_missing_columns():
    content = b"data,valor\n2026-11-01,10\n"

    with pytest.raises(ReaderError):
        CSVReader().read(content)


def test_raises_on_invalid_amount():
    content = b"date,description,amount\n2026-11-01,Teste,not-a-number\n"

    with pytest.raises(ReaderError):
        CSVReader().read(content)


def test_empty_file_returns_no_transactions():
    content = b"date,description,amount\n"

    result = CSVReader().read(content)

    assert result.transactions == []
    assert result.period_start is None
