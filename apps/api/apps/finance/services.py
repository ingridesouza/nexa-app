from datetime import date, timedelta
from decimal import Decimal

from django.db.models import Q, Sum
from django.utils import timezone

from .models import Category, CategoryKind, Transaction


class InvalidCategory(Exception):
    pass


def _current_month_bounds() -> tuple[date, date]:
    today = timezone.localdate()
    start = today.replace(day=1)
    if today.month == 12:
        next_month = today.replace(year=today.year + 1, month=1, day=1)
    else:
        next_month = today.replace(month=today.month + 1, day=1)
    end = next_month - timedelta(days=1)
    return start, end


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
    if category and not _category_queryset_for_user(user).filter(id=category.id).exists():
        raise InvalidCategory
    return Transaction.objects.create(user=user, **payload)


def list_transactions(
    user,
    start: date | None = None,
    end: date | None = None,
    kind: str | None = None,
):
    if start is None or end is None:
        default_start, default_end = _current_month_bounds()
        start = start or default_start
        end = end or default_end

    queryset = Transaction.objects.filter(
        user=user,
        occurred_at__date__gte=start,
        occurred_at__date__lte=end,
    )
    if kind:
        queryset = queryset.filter(kind=kind)
    return queryset.order_by("-occurred_at")


def get_month_summary(user, start: date | None = None, end: date | None = None):
    if start is None or end is None:
        default_start, default_end = _current_month_bounds()
        start = start or default_start
        end = end or default_end

    base_queryset = Transaction.objects.filter(
        user=user,
        occurred_at__date__gte=start,
        occurred_at__date__lte=end,
    )

    income_total = (
        base_queryset.filter(kind=CategoryKind.INCOME).aggregate(total=Sum("amount"))[
            "total"
        ]
        or Decimal("0.00")
    )
    expense_total = (
        base_queryset.filter(kind=CategoryKind.EXPENSE).aggregate(total=Sum("amount"))[
            "total"
        ]
        or Decimal("0.00")
    )
    net_total = income_total - expense_total

    return {
        "income_total": f"{income_total:.2f}",
        "expense_total": f"{expense_total:.2f}",
        "net_total": f"{net_total:.2f}",
    }
