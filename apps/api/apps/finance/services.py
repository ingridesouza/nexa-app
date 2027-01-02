from datetime import date, datetime, timedelta
from decimal import Decimal

from django.db.models import Q, Sum
from django.utils import timezone

from .duplicates import Incoming, already_recorded
from .models import (
    Account,
    Budget,
    Category,
    CategoryKind,
    Transaction,
    TransactionNature,
)
from .text import describe


class InvalidCategory(Exception):
    pass


class InvalidMonth(Exception):
    pass


def real_movements(queryset):
    """Money moved between the user's own accounts, or used to pay a card
    bill, is neither income nor spending."""
    return queryset.filter(nature=TransactionNature.NORMAL)


def list_accounts(user):
    return Account.objects.filter(user=user).order_by("-is_active", "name")


def create_account(user, payload: dict) -> Account:
    return Account.objects.create(user=user, **payload)


def normalize_month(value: str | date | None) -> date:
    if value is None:
        today = timezone.localdate()
        return today.replace(day=1)
    if isinstance(value, str):
        try:
            parsed = datetime.strptime(value, "%Y-%m").date()
        except ValueError as exc:
            raise InvalidMonth from exc
        return parsed.replace(day=1)
    if isinstance(value, date):
        return value.replace(day=1)
    raise InvalidMonth


def _current_month_bounds() -> tuple[date, date]:
    today = timezone.localdate()
    start = today.replace(day=1)
    if today.month == 12:
        next_month = today.replace(year=today.year + 1, month=1, day=1)
    else:
        next_month = today.replace(month=today.month + 1, day=1)
    end = next_month - timedelta(days=1)
    return start, end


def month_bounds(month: date) -> tuple[date, date]:
    start = month.replace(day=1)
    if month.month == 12:
        next_month = month.replace(year=month.year + 1, month=1, day=1)
    else:
        next_month = month.replace(month=month.month + 1, day=1)
    end = next_month - timedelta(days=1)
    return start, end


def _format_amount(value: Decimal) -> str:
    return f"{value:.2f}"


def list_categories(user, kind: str | None = None):
    queryset = Category.objects.filter(
        Q(user=user) | Q(user__isnull=True, is_default=True)
    )
    if kind:
        queryset = queryset.filter(kind=kind)
    return queryset.order_by("-is_default", "name")


def create_category(user, payload: dict):
    return Category.objects.create(user=user, is_default=False, **payload)


def _category_queryset_for_user(user):
    return Category.objects.filter(Q(user=user) | Q(user__isnull=True, is_default=True))


def create_transaction(user, payload: dict):
    category = payload.get("category")
    if (
        category
        and not _category_queryset_for_user(user).filter(id=category.id).exists()
    ):
        raise InvalidCategory
    return Transaction.objects.create(user=user, **payload)


def find_repeat(user, payload: dict):
    """A movement already here that the one being typed seems to repeat."""
    moment = payload.get("occurred_at") or timezone.now()
    item = Incoming(
        kind=payload["kind"],
        amount=payload["amount"],
        day=timezone.localtime(moment).date(),
        description=payload.get("note", ""),
        from_bank=False,
    )
    return already_recorded(user, [item])[0]


def repeat_notice(existing) -> str:
    name = describe(existing.original_description or existing.note)[0]
    what = "um gasto" if existing.kind == CategoryKind.EXPENSE else "uma entrada"
    value = f"{existing.amount:,.2f}".translate(str.maketrans(",.", ".,"))
    day = timezone.localtime(existing.occurred_at).strftime("%d/%m")
    label = f" ({name[:40]})" if name else ""
    return f"Já existe {what} de R$ {value} em {day}{label}."


def list_transactions(
    user,
    start: date | None = None,
    end: date | None = None,
    kind: str | None = None,
    everything: bool = False,
):
    queryset = Transaction.objects.filter(user=user).select_related("category")
    if not everything:
        if start is None or end is None:
            default_start, default_end = _current_month_bounds()
            start = start or default_start
            end = end or default_end
        queryset = queryset.filter(
            occurred_at__date__gte=start, occurred_at__date__lte=end
        )
    if kind:
        queryset = queryset.filter(kind=kind)
    return queryset.order_by("-occurred_at")


def get_month_summary(user, start: date | None = None, end: date | None = None):
    if start is None or end is None:
        default_start, default_end = _current_month_bounds()
        start = start or default_start
        end = end or default_end

    base_queryset = real_movements(Transaction.objects.filter(user=user)).filter(
        occurred_at__date__gte=start,
        occurred_at__date__lte=end,
    )

    income_total = base_queryset.filter(kind=CategoryKind.INCOME).aggregate(
        total=Sum("amount")
    )["total"] or Decimal("0.00")
    expense_total = base_queryset.filter(kind=CategoryKind.EXPENSE).aggregate(
        total=Sum("amount")
    )["total"] or Decimal("0.00")
    net_total = income_total - expense_total

    return {
        "income_total": _format_amount(income_total),
        "expense_total": _format_amount(expense_total),
        "net_total": _format_amount(net_total),
    }


def upsert_budget(user, category, month: date, limit_amount: Decimal) -> Budget:
    budget, _ = Budget.objects.update_or_create(
        user=user,
        category=category,
        month=month,
        defaults={"limit_amount": limit_amount},
    )
    return budget


def list_budgets(user, month: date):
    return Budget.objects.filter(user=user, month=month).select_related("category")


def get_budget_progress(user, month: date):
    start, end = month_bounds(month)

    budgets = list_budgets(user, month)
    budget_by_category = {budget.category_id: budget for budget in budgets}

    expenses = (
        real_movements(Transaction.objects.filter(user=user))
        .filter(
            kind=CategoryKind.EXPENSE,
            occurred_at__date__gte=start,
            occurred_at__date__lte=end,
        )
        .values("category_id")
        .annotate(total=Sum("amount"))
    )

    spent_map = {
        row["category_id"]: row["total"] or Decimal("0.00") for row in expenses
    }

    categories_payload = []
    for budget in budgets:
        if budget.category_id is None:
            continue
        spent = spent_map.get(budget.category_id, Decimal("0.00"))
        percent_used = (
            int((spent / budget.limit_amount) * 100) if budget.limit_amount else 0
        )
        remaining = budget.limit_amount - spent
        categories_payload.append(
            {
                "category_id": str(budget.category_id),
                "name": budget.category.name if budget.category else "Sem categoria",
                "spent": _format_amount(spent),
                "limit": _format_amount(budget.limit_amount),
                "percent_used": percent_used,
                "remaining": _format_amount(remaining),
            }
        )

    uncategorized_spent = spent_map.get(None, Decimal("0.00"))

    general_budget = budget_by_category.get(None)
    total_spent = sum(spent_map.values(), Decimal("0.00"))
    if general_budget:
        total_limit = general_budget.limit_amount
        total_remaining = total_limit - total_spent
    else:
        total_limit = Decimal("0.00")
        total_remaining = Decimal("0.00")

    return {
        "month": month.strftime("%Y-%m"),
        "totals": {
            "spent": _format_amount(total_spent),
            "limit": _format_amount(total_limit),
            "remaining": _format_amount(total_remaining),
        },
        "categories": categories_payload,
        "uncategorized": {
            "spent": _format_amount(uncategorized_spent),
            "limit": None,
            "percent_used": None,
            "remaining": None,
        },
    }
