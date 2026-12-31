"""Everything the person has put aside, in one answer."""

from datetime import date

from apps.finance.text import describe

from .banks import bank_list
from .models import Investment
from .services import (
    PENDING_SHOWN,
    ZERO,
    bank_key,
    investment_data,
    money,
    pending_lines,
    reserve_status,
)


def get_overview(user, month: date | None = None) -> dict:
    investments = list(Investment.objects.filter(user=user))
    total = sum((i.balance for i in investments), ZERO)
    banks: dict = {}
    for investment in investments:
        entry = banks.setdefault(
            bank_key(investment.institution), [investment.institution, ZERO]
        )
        entry[1] += investment.balance
    pending = pending_lines(user)

    return {
        "total": money(total),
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
            }
            for line in pending[:PENDING_SHOWN]
        ],
    }
