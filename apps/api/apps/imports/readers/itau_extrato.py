import re
from datetime import date
from decimal import Decimal

from .base import RawTransaction, ReaderError, ReadResult
from .text_utils import extract_pdf_text, find_trailing_amount, parse_brl_amount

_DATE_LINE_RE = re.compile(r"^(\d{2})/(\d{2})/(\d{4})\s*(.*)$")
_BALANCE_ONLY_RE = re.compile(r"^R\$ ?-?[\d.,]+$")


def parse_itau_extrato_text(full_text: str) -> ReadResult:
    """Parses the Itau "Extrato conta corrente" ledger.

    Rows are DD/MM/YYYY + description + trailing signed amount, in
    descending date order (newest first). A row with a date and only a
    trailing amount (no description) is a running-balance checkpoint, not
    a transaction. "Lancamentos futuros" lists scheduled items that have
    not happened yet, so they are skipped entirely.
    """
    transactions: list[RawTransaction] = []
    balance_checkpoints: list[tuple[date, Decimal]] = []
    closing_balance = None
    in_future_section = False
    past_saldo_em_conta = False

    for raw_line in full_text.splitlines():
        line = raw_line.strip()
        if not line:
            continue

        if line.startswith("Saldo em conta"):
            past_saldo_em_conta = True
            continue
        if (
            past_saldo_em_conta
            and closing_balance is None
            and _BALANCE_ONLY_RE.match(line)
        ):
            closing_balance = parse_brl_amount(line)
            past_saldo_em_conta = False
            continue

        if "futuros" in line.lower() or line.lower().startswith("saídas futuras"):
            in_future_section = True
            continue
        if line.strip().lower() == "lançamentos":
            in_future_section = False
            continue
        if line.lower().startswith("data lan"):
            continue

        date_match = _DATE_LINE_RE.match(line)
        if date_match:
            if in_future_section:
                continue
            day, month, year, rest = date_match.groups()
            rest = rest.strip()
            if not rest:
                continue
            found = find_trailing_amount(rest)
            if found is None:
                continue
            description, amount = found
            occurred_at = date(int(year), int(month), int(day))
            if not description:
                balance_checkpoints.append((occurred_at, amount))
                continue
            transactions.append(
                RawTransaction(
                    occurred_at=occurred_at, description=description, amount=amount
                )
            )
            continue

        if in_future_section:
            continue

        # Continuation of the previous transaction's wrapped description.
        if transactions and find_trailing_amount(line) is None:
            transactions[-1].description = (
                f"{transactions[-1].description} {line}".strip()
            )

    if not transactions:
        raise ReaderError("Nenhum lancamento encontrado no extrato.")

    opening_balance = balance_checkpoints[-1][1] if balance_checkpoints else None

    dates = [t.occurred_at for t in transactions]
    return ReadResult(
        transactions=transactions,
        opening_balance=opening_balance,
        closing_balance=closing_balance,
        period_start=min(dates),
        period_end=max(dates),
    )


class ItauExtratoReader:
    def read(self, raw: bytes) -> ReadResult:
        return parse_itau_extrato_text(extract_pdf_text(raw))
