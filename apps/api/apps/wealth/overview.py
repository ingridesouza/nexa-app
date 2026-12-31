"""Everything the person has put aside, in one answer."""

from datetime import date

from apps.finance.text import describe

from .banks import bank_list
from .history import earned_since, evolution
from .models import Investment
from .services import (
    MOVES_SHOWN,
    PENDING_SHOWN,
    ZERO,
    bank_key,
    investment_data,
    money,
    move_data,
    pending_lines,
    reserve_status,
    suggestions,
)


def get_overview(user, month: date | None = None) -> dict:
    investments = list(
        Investment.objects.filter(user=user).prefetch_related("records", "moves")
    )
    total = sum((i.balance for i in investments), ZERO)
    banks: dict = {}
    for investment in investments:
        entry = banks.setdefault(
            bank_key(investment.institution), [investment.institution, ZERO]
        )
        entry[1] += investment.balance
    pending = pending_lines(user)
    shown = pending[:PENDING_SHOWN]
    suggested = suggestions(user, shown)
    kept = [i for i in investments if i.is_reserve]

    return {
        "total": money(total),
        "earned_12m": money(sum((earned_since(i) for i in investments), ZERO)),
        "evolution": evolution(investments),
        "reserve_evolution": evolution(kept),
        "investments": [investment_data(i) for i in investments],
        "by_bank": [
            {
                "name": name,
                "total": money(value),
                "percent": int(value * 100 / total) if total else 0,
            }
            for name, value in sorted(banks.values(), key=lambda item: -item[1])
        ],
        "reserve": reserve_status(user, investments),
        "banks": bank_list(user, month),
        "pending_count": len(pending),
        "pending_lines": [
            {
                "id": str(line.id),
                "description": describe(line.original_description)[0],
                "kind": "DEPOSIT" if line.kind == "EXPENSE" else "WITHDRAWAL",
                "amount": money(line.amount),
                "date": line.day.isoformat(),
                "institution": line.account.institution if line.account else None,
                "suggested": suggested.get(line.id),
            }
            for line in shown
        ],
    }


def investment_detail(investment: Investment) -> dict:
    moves = investment.moves.select_related("category", "investment")
    return {
        **investment_data(investment),
        "evolution": evolution([investment]),
        "moves": [move_data(m) for m in moves[:MOVES_SHOWN]],
    }
