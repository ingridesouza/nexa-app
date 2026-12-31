"""How much to keep each month, and when a target is reached at that rate."""

from datetime import date, timedelta
from decimal import ROUND_UP, Decimal
from math import ceil

from django.utils import timezone

from .models import InvestmentMove, MoveKind

ZERO = Decimal("0.00")
CENT = Decimal("0.01")
PACE_DAYS = 90
PACE_MONTHS = 3
OPTIONS = (6, 12, 24)
FAR_AWAY = 600


def months_ahead(day: date, months: int) -> str:
    index = day.year * 12 + day.month - 1 + months
    return f"{index // 12:04d}-{index % 12 + 1:02d}"


def monthly_to_reach(missing: Decimal, months: int) -> Decimal:
    return (missing / months).quantize(CENT, rounding=ROUND_UP)


def months_until(day: date) -> int:
    today = timezone.localdate()
    return max(1, (day.year - today.year) * 12 + day.month - today.month)


def pace(moves: list[InvestmentMove]) -> Decimal | None:
    """What has really been kept per month lately, withdrawals taken out."""
    since = timezone.localdate() - timedelta(days=PACE_DAYS)
    net = sum(
        (
            m.amount if m.kind == MoveKind.DEPOSIT else -m.amount
            for m in moves
            if m.occurred_on >= since
        ),
        ZERO,
    )
    return (net / PACE_MONTHS).quantize(CENT) if net > 0 else None


def _arrival(missing: Decimal, monthly: Decimal | None) -> dict | None:
    if not monthly or monthly <= 0:
        return None
    months = ceil(missing / monthly)
    if months > FAR_AWAY:
        return None
    return {
        "monthly": f"{monthly:.2f}",
        "months": months,
        "month": months_ahead(timezone.localdate(), months),
    }


def reserve_plan(
    missing: Decimal | None,
    moves: list[InvestmentMove],
    income: Decimal | None,
    expense: Decimal | None,
) -> dict | None:
    if not missing or missing <= 0:
        return None
    spare = income - expense if income and expense else None
    return {
        "options": [
            {"months": n, "monthly": f"{monthly_to_reach(missing, n):.2f}"}
            for n in OPTIONS
        ],
        "pace": _arrival(missing, pace(moves)),
        "spare": _arrival(missing, spare),
    }
