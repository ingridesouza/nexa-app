import csv
import io
from datetime import datetime
from decimal import Decimal, InvalidOperation

from .base import RawTransaction, ReaderError, ReadResult, check_file_size

REQUIRED_COLUMNS = {"date", "description", "amount"}
DATE_FORMATS = ("%Y-%m-%d", "%d/%m/%Y")


def parse_amount(value: str) -> Decimal:
    cleaned = value.strip().replace("R$", "").strip()
    has_dot = "." in cleaned
    has_comma = "," in cleaned
    if has_dot and has_comma:
        cleaned = cleaned.replace(".", "").replace(",", ".")
    elif has_comma:
        cleaned = cleaned.replace(",", ".")
    try:
        return Decimal(cleaned)
    except InvalidOperation as exc:
        raise ReaderError(f"Valor invalido: {value!r}") from exc


def parse_date(value: str):
    value = value.strip()
    for fmt in DATE_FORMATS:
        try:
            return datetime.strptime(value, fmt).date()
        except ValueError:
            continue
    raise ReaderError(f"Data invalida: {value!r}")


class CSVReader:
    """Generic CSV reader: header `date,description,amount` (any order).

    date accepts YYYY-MM-DD or DD/MM/YYYY. amount accepts "1234.56",
    "1234,56" or "1.234,56", signed (negative = saida).
    """

    def read(self, raw: bytes) -> ReadResult:
        check_file_size(raw)
        text = raw.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(text))
        if reader.fieldnames is None:
            raise ReaderError("Arquivo CSV vazio.")

        headers = {name.strip().lower() for name in reader.fieldnames}
        missing = REQUIRED_COLUMNS - headers
        if missing:
            raise ReaderError(
                f"Colunas obrigatorias faltando no CSV: {', '.join(sorted(missing))}."
            )

        transactions: list[RawTransaction] = []
        for row in reader:
            normalized = {k.strip().lower(): v for k, v in row.items() if k}
            if not normalized.get("date") and not normalized.get("description"):
                continue
            transactions.append(
                RawTransaction(
                    occurred_at=parse_date(normalized["date"]),
                    description=normalized["description"].strip(),
                    amount=parse_amount(normalized["amount"]),
                )
            )

        if not transactions:
            return ReadResult(transactions=transactions)

        dates = [t.occurred_at for t in transactions]
        return ReadResult(
            transactions=transactions,
            period_start=min(dates),
            period_end=max(dates),
        )
