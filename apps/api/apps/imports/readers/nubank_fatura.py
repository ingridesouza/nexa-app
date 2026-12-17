import re
from datetime import date

from .base import RawTransaction, ReaderError, ReadResult
from .text_utils import MONTH_ABBR, extract_pdf_text, find_trailing_amount

_DUE_DATE_RE = re.compile(r"Data de vencimento:\s*(\d{2}) ([A-Z]{3}) (\d{4})")
_FATURA_ANTERIOR_RE = re.compile(r"^Fatura anterior\b")
_TOTAL_A_PAGAR_RE = re.compile(r"^Total a pagar\b")
_PURCHASE_LINE_RE = re.compile(r"^(\d{2}) ([A-Z]{3}) •+ ?\d{4}\s+(.+)$")
_PAYMENT_LINE_RE = re.compile(r"^(\d{2}) ([A-Z]{3}) Pagamento em \d{2} [A-Z]{3}")


def _year_for_month(month: int, due_month: int, due_year: int) -> int:
    return due_year if month <= due_month else due_year - 1


def parse_nubank_fatura_text(full_text: str) -> ReadResult:
    """Parses a Nubank credit card invoice (fatura).

    Purchases are stored as negative amounts (they increase what is owed);
    payments are stored as positive amounts (they reduce it) - the same
    sign convention used for bank account statements, treating the
    invoice as the card's own mini-ledger.
    """
    due_match = _DUE_DATE_RE.search(full_text)
    if not due_match:
        raise ReaderError("Nao encontrei a data de vencimento da fatura.")
    due_day, due_month_abbr, due_year = due_match.groups()
    due_month = MONTH_ABBR[due_month_abbr.upper()]
    due_year = int(due_year)

    opening_balance = None
    closing_balance = None
    transactions: list[RawTransaction] = []

    for raw_line in full_text.splitlines():
        line = raw_line.strip()
        if not line:
            continue

        if _FATURA_ANTERIOR_RE.match(line) and opening_balance is None:
            found = find_trailing_amount(line)
            if found is not None:
                opening_balance = -found[1]
            continue

        if _TOTAL_A_PAGAR_RE.match(line) and closing_balance is None:
            found = find_trailing_amount(line)
            if found is not None:
                closing_balance = -found[1]
            continue

        purchase_match = _PURCHASE_LINE_RE.match(line)
        if purchase_match:
            day, month_abbr, rest = purchase_match.groups()
            found = find_trailing_amount(rest)
            if found is None:
                continue
            description, amount = found
            month = MONTH_ABBR.get(month_abbr.upper())
            if month is None:
                continue
            occurred_at = date(
                _year_for_month(month, due_month, due_year), month, int(day)
            )
            transactions.append(
                RawTransaction(
                    occurred_at=occurred_at, description=description, amount=-amount
                )
            )
            continue

        payment_match = _PAYMENT_LINE_RE.match(line)
        if payment_match:
            day, month_abbr = payment_match.groups()
            # The amount is a Unicode-minus-prefixed value on the same
            # line; find_trailing_amount handles that sign already, we
            # just flip it back since a payment reduces what is owed.
            found = find_trailing_amount(line)
            if found is None:
                continue
            _, amount = found
            month = MONTH_ABBR.get(month_abbr.upper())
            if month is None:
                continue
            occurred_at = date(
                _year_for_month(month, due_month, due_year), month, int(day)
            )
            transactions.append(
                RawTransaction(
                    occurred_at=occurred_at,
                    description="Pagamento da fatura",
                    amount=-amount,
                )
            )

    if not transactions:
        raise ReaderError("Nenhuma transacao encontrada na fatura.")

    dates = [t.occurred_at for t in transactions]
    return ReadResult(
        transactions=transactions,
        opening_balance=opening_balance,
        closing_balance=closing_balance,
        period_start=min(dates),
        period_end=max(dates),
    )


class NubankFaturaReader:
    def read(self, raw: bytes) -> ReadResult:
        return parse_nubank_fatura_text(extract_pdf_text(raw))
