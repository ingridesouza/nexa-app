import re

from .base import RawTransaction, ReaderError, ReadResult
from .text_utils import (
    extract_pdf_text,
    find_trailing_amount,
    parse_brl_amount,
    parse_day_month_year,
)

_DAY_HEADER_RE = re.compile(r"^(\d{2}) ([A-Z]{3}) (\d{4})\b")
_SECTION_RE = re.compile(r"Total de (entradas|sa.das)", re.IGNORECASE)
_SKIP_PREFIXES = (
    "Saldo inicial",
    "Saldo final do per",
    "Rendimento l",
    "Saldo do dia",
    "Movimenta",
    "VALORES EM",
)


def _is_skippable_info_line(line: str) -> bool:
    return any(line.startswith(prefix) for prefix in _SKIP_PREFIXES)


def parse_nubank_extrato_text(full_text: str) -> ReadResult:
    """Parses the "Movimentacoes" ledger shared by Nubank PF and PJ extratos.

    Per-line amounts in this layout are unsigned; the sign is only ever
    stated on the day header or on a standalone "Total de entradas/saidas"
    subtotal line, so the current sign is tracked as a running section
    state rather than read per transaction.
    """
    transactions: list[RawTransaction] = []
    opening_balance = None
    closing_balance = None

    current_date = None
    current_sign = 1

    for raw_line in full_text.splitlines():
        line = raw_line.strip()
        if not line:
            continue

        if line.startswith("Saldo inicial"):
            rest = line[len("Saldo inicial") :].strip()
            if rest:
                opening_balance = parse_brl_amount(rest)
            continue

        if line.startswith("Saldo final do per"):
            match = find_trailing_amount(line)
            if match is not None:
                closing_balance = match[1]
            continue

        if _is_skippable_info_line(line):
            continue

        day_match = _DAY_HEADER_RE.match(line)
        if day_match:
            current_date = parse_day_month_year(*day_match.groups())
            section = _SECTION_RE.search(line)
            if section:
                current_sign = -1 if section.group(1).lower().startswith("sa") else 1
            continue

        section_only = _SECTION_RE.match(line)
        if section_only:
            current_sign = -1 if section_only.group(1).lower().startswith("sa") else 1
            continue

        found = find_trailing_amount(line)
        if found is None:
            # Continuation of the previous transaction's description
            # (wrapped counterparty/address info) - append if there is one.
            if transactions:
                transactions[-1].description = (
                    f"{transactions[-1].description} {line}".strip()
                )
            continue

        description, amount = found
        if not description or current_date is None:
            continue

        transactions.append(
            RawTransaction(
                occurred_at=current_date,
                description=description,
                amount=amount * current_sign,
            )
        )

    if not transactions:
        raise ReaderError("Nenhuma movimentacao encontrada no extrato.")

    dates = [t.occurred_at for t in transactions]
    return ReadResult(
        transactions=transactions,
        opening_balance=opening_balance,
        closing_balance=closing_balance,
        period_start=min(dates),
        period_end=max(dates),
    )


class NubankExtratoReader:
    """Reads Nubank account statements (PF and PJ use the same layout)."""

    def read(self, raw: bytes) -> ReadResult:
        return parse_nubank_extrato_text(extract_pdf_text(raw))
