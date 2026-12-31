"""How what was put aside changed over time, computed from what is known.

Only balances the person gave are stored. Between two of them the value moves
with each deposit and withdrawal registered after the earlier one.
"""

from datetime import date, timedelta
from decimal import Decimal

from django.utils import timezone

from .models import BalanceRecord, Investment

ZERO = Decimal("0.00")
POINTS_SHOWN = 8


def record_balance(investment: Investment, earned: Decimal | None = ZERO) -> None:
    """Keeps today's balance. `earned` of None means a correction, not a gain."""
    record, _ = BalanceRecord.objects.get_or_create(
        investment=investment,
        day=timezone.localdate(),
        defaults={"balance": investment.balance, "informed_at": timezone.now()},
    )
    record.balance = investment.balance
    record.earned = ZERO if earned is None else record.earned + earned
    record.informed_at = timezone.now()
    record.save()


def earned_since(investment: Investment, days: int = 365) -> Decimal:
    since = timezone.localdate() - timedelta(days=days)
    return sum((r.earned for r in investment.records.all() if r.day >= since), ZERO)


def _value_on(investment: Investment, day: date) -> Decimal | None:
    if day >= timezone.localdate():
        return investment.balance
    known = [r for r in investment.records.all() if r.day <= day]
    if not known:
        return None
    last = max(known, key=lambda r: r.day)
    moved = sum(
        (
            m.effect
            for m in investment.moves.all()
            if m.created_at > last.informed_at and m.occurred_on <= day
        ),
        ZERO,
    )
    return last.balance + moved


def evolution(investments: list[Investment]) -> list[dict]:
    """The total on each day something changed, oldest first."""
    days: set[date] = set()
    for investment in investments:
        records = investment.records.all()
        if not records:
            continue
        first = min(r.day for r in records)
        days.update(r.day for r in records)
        days.update(
            m.occurred_on
            for m in investment.moves.all()
            if m.effect and m.occurred_on >= first
        )
    today = timezone.localdate()
    if days:
        days.add(today)
    points = []
    for day in sorted(d for d in days if d <= today)[-POINTS_SHOWN:]:
        values = [_value_on(i, day) for i in investments]
        total = sum((v for v in values if v is not None), ZERO)
        points.append({"date": day.isoformat(), "total": f"{total:.2f}"})
    return points
