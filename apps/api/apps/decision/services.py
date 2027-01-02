"""Whether a purchase fits the month, from what is really free in it."""

from datetime import date
from decimal import Decimal

from django.db.models import Sum
from django.utils import timezone
from django.utils.translation import gettext_lazy as _

from apps.finance.insights import get_insights
from apps.finance.models import Budget, CategoryKind, Transaction
from apps.finance.services import month_bounds

ZERO = Decimal("0.00")
# Taking more than this share of what is free leaves the month tight.
TIGHT_SHARE = Decimal("0.5")


def check(user, amount: Decimal, month: date, category=None) -> dict:
    limit = _limit(user, amount, month, category)
    basis = _basis(user, amount) if month == _current_month() else None
    over_limit = bool(limit) and Decimal(limit["after"]) > Decimal(limit["limit"])
    free = Decimal(basis["free"]) if basis else None

    if free is not None and amount > free:
        verdict = "no"
        title = _("Não cabe neste mês.")
        message = _("O que está livre não cobre essa compra.")
    elif over_limit:
        verdict = "no"
        title = _("Passa do seu limite.")
        message = _("É mais do que você definiu para este mês.")
    elif free is not None and amount > free * TIGHT_SHARE:
        verdict = "tight"
        title = _("Cabe, mas aperta.")
        message = _("Leva mais da metade do que está livre.")
    elif free is not None or limit:
        verdict = "fits"
        title = _("Cabe no seu mês.")
        message = _("Dá para fazer sem apertar o resto.")
    else:
        verdict = "unknown"
        title = _("Ainda não dá para dizer.")
        message = _("Falta saber quanto você recebe por mês ou definir um limite.")

    payload = {
        "can_spend": verdict in ("fits", "tight"),
        "verdict": verdict,
        "title": title,
        "message": message,
        "basis": basis,
    }
    if limit:
        payload["details"] = limit
    return payload


def _current_month() -> date:
    return timezone.localdate().replace(day=1)


def _basis(user, amount: Decimal) -> dict | None:
    """The same figures the home screen shows, so both always agree."""
    insights = get_insights(user, _current_month())
    income = insights["upcoming"]["income"]
    if not income:
        return None

    income = Decimal(income)
    spent = Decimal(insights["expense_total"])
    pace = insights["pace"]
    to_come = Decimal(pace["to_come"]) if pace else ZERO
    free = income - spent - to_come
    today = timezone.localdate()
    _start, end = month_bounds(_current_month())
    days_left = (end - today).days + 1
    after = free - amount

    return {
        "income": f"{income:.2f}",
        "income_source": insights["upcoming"]["income_source"],
        "spent": f"{spent:.2f}",
        "to_come": f"{to_come:.2f}",
        "free": f"{free:.2f}",
        "after": f"{after:.2f}",
        "days_left": days_left,
        "per_day_after": f"{max(after, ZERO) / days_left:.2f}",
    }


def _limit(user, amount: Decimal, month: date, category) -> dict | None:
    """The limit that applies: the category's, else the month's."""
    start, end = month_bounds(month)
    expenses = Transaction.objects.filter(
        user=user,
        kind=CategoryKind.EXPENSE,
        set_aside=False,
        occurred_at__date__gte=start,
        occurred_at__date__lte=end,
    )
    budgets = Budget.objects.filter(user=user, month=month)

    budget = budgets.filter(category=category).first() if category else None
    if budget:
        expenses = expenses.filter(category=category)
    else:
        budget = budgets.filter(category__isnull=True).first()
    if not budget:
        return None

    spent = expenses.aggregate(total=Sum("amount"))["total"] or ZERO
    return {
        "spent": f"{spent:.2f}",
        "limit": f"{budget.limit_amount:.2f}",
        "after": f"{spent + amount:.2f}",
    }
