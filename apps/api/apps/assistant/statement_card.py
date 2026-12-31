"""The card that shows what was read from a statement, before anything is saved."""

from decimal import Decimal

from apps.finance.models import AccountType
from apps.imports import preview
from apps.imports.readers.base import ReadResult
from apps.imports.readers.identify import StatementInfo, holder_matches
from apps.imports.services import BALANCE_TOLERANCE, preview_movements

from .formatting import br_date, brl
from .models import ActionKind
from .proposals import Draft

TITLE = "Posso gravar o que li?"


def draft_statement(
    user, info: StatementInfo, result: ReadResult, file_hash: str
) -> tuple[Draft | None, dict]:
    """The card, and what the model may know about it. No card when the file
    brings nothing new. The holder's name and document never go to the model.
    """
    movements = preview_movements(user, info, result)
    new = [m for m in movements if not m["known"]]
    if not new:
        return None, {}

    is_card = info.account_type == AccountType.CREDIT_CARD
    money_in = sum((m["amount"] for m in new if m["amount"] > 0), Decimal("0.00"))
    money_out = -sum((m["amount"] for m in new if m["amount"] < 0), Decimal("0.00"))
    known = len(movements) - len(new)
    start = info.period_start or result.period_start
    end = info.period_end or result.period_end
    matches = holder_matches(user.full_name, info.holder_name)
    balances = _balances_match(result)

    account = "fatura do cartão" if is_card else "extrato da conta"
    suffix = f" · final {info.account_suffix}" if info.account_suffix else ""
    lines = [f"{info.bank_name} · {account}{suffix}"]
    if info.holder_name:
        note = {
            True: " (confere com o seu cadastro)",
            False: " (nome diferente do seu cadastro)",
        }.get(matches, "")
        lines.append(f"Titular: {info.holder_name}{note}")
    if start and end:
        lines.append(f"Período: {br_date(start)} a {br_date(end)}")
    count = (
        "1 movimentação nova" if len(new) == 1 else f"{len(new)} movimentações novas"
    )
    if known:
        count += f" · {known} já no Nexa, não repito"
    lines.append(count)
    for m in movements:
        # Said one by one: the person can tell if it was a different purchase.
        if m["planned"]:
            lines.append(
                f"Confirma o que você anotou: {m['typed'][:40]} · "
                f"{brl(abs(m['amount']))}"
            )
        elif m["typed"] is not None:
            lines.append(
                f"Você já tinha registrado: {br_date(m['date'])[:5]} · "
                f"{m['typed'][:40] or m['description'][:40]} · {brl(abs(m['amount']))}"
            )
    if is_card:
        lines.append(f"Compras {brl(money_out)} · Pagamentos {brl(money_in)}")
    else:
        lines.append(f"Entradas {brl(money_in)} · Saídas {brl(money_out)}")
    if balances is not None:
        lines.append(
            "A soma confere com o saldo do arquivo."
            if balances
            else "Atenção: a soma não fecha com o saldo do arquivo."
        )
    for m in new:
        sign = "+" if m["amount"] > 0 else "−"
        lines.append(
            f"{br_date(m['date'])[:5]} · {m['description'][:60]} · "
            f"{sign} {brl(abs(m['amount']))}"
            + (f" · {m['category']}" if m["category"] else "")
        )

    payload = preview.pack(info, result, file_hash)
    summary = {
        "bank": info.bank_name,
        "account_type": info.account_type,
        "period_start": start and start.isoformat(),
        "period_end": end and end.isoformat(),
        "movements_to_save": len(new),
        "already_known": known,
        "money_in": str(money_in),
        "money_out": str(money_out),
        "holder_is_the_user": matches,
        "balance_does_not_match": balances is False,
    }
    return Draft(ActionKind.IMPORT_STATEMENT, payload, TITLE, lines), summary


def _balances_match(result: ReadResult) -> bool | None:
    if result.opening_balance is None or result.closing_balance is None:
        return None
    moved = sum((t.amount for t in result.transactions), Decimal("0.00"))
    difference = result.opening_balance + moved - result.closing_balance
    return abs(difference) <= BALANCE_TOLERANCE
