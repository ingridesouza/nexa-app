"""What the screens show about a month, computed from the user's own movements."""

from collections import defaultdict
from datetime import date
from decimal import Decimal
from statistics import median

from django.utils import timezone

from . import outlook
from .models import CategoryKind, Transaction, TransactionNature
from .services import month_bounds, real_movements
from .text import describe, installment, place_key

ZERO = Decimal("0.00")
SERIES_MONTHS = 6
AVERAGE_MONTHS = 3
TOP_PLACES = 5
RECENT_COUNT = 5
# A charge "repeats" when its value stays this close to the usual one.
RECURRING_TOLERANCE = Decimal("0.10")
UNCATEGORIZED = "Sem categoria"


def get_insights(user, month: date | None = None) -> dict:
    months = list(
        real_movements(Transaction.objects.filter(user=user)).dates(
            "occurred_at", "month", order="DESC"
        )
    )
    selected = month or _default_month(months)

    first = _shift(selected, -(SERIES_MONTHS - 1))
    _, last_day = month_bounds(selected)
    rows = list(
        real_movements(Transaction.objects.filter(user=user))
        .filter(occurred_at__date__gte=first, occurred_at__date__lte=last_day)
        .select_related("category", "account")
        .order_by("-occurred_at", "-created_at")
    )

    by_month: dict[date, list] = defaultdict(list)
    for row in rows:
        by_month[row.day.replace(day=1)].append(row)

    today = timezone.localdate()
    running = selected == today.replace(day=1)
    current = by_month.get(selected, [])
    # In the running month, what has not happened yet is not spent.
    ahead = [r for r in current if running and r.day > today]
    current = [r for r in current if r not in ahead]
    expenses = [r for r in current if r.kind == CategoryKind.EXPENSE]
    income_total = _total(r for r in current if r.kind == CategoryKind.INCOME)
    expense_total = _total(expenses)

    # Earlier months with spending, the base for "above your usual".
    earlier = [
        [r for r in by_month[m] if r.kind == CategoryKind.EXPENSE]
        for m in (_shift(selected, -i) for i in range(1, AVERAGE_MONTHS + 1))
        if m in by_month
    ]
    earlier = [rows_of_month for rows_of_month in earlier if rows_of_month]

    biggest = max(expenses, key=lambda r: r.amount, default=None)
    previous = by_month.get(_shift(selected, -1), [])
    recurring = _recurring(by_month, selected)
    installments = outlook.open_installments(previous + current)

    pace = None
    if running:
        income, _source = _expected_income(user, selected, by_month)
        planned = [
            (_title(r), r.amount) for r in ahead if r.kind == CategoryKind.EXPENSE
        ]
        planned += [(_title(r), r.amount) for r in _set_aside(user, selected)]
        pace = outlook.pace(today, expenses, income, recurring, installments, planned)

    return {
        "month": _label(selected),
        "months": [_label(m) for m in months],
        "count": len(current),
        "uncategorized_count": sum(1 for r in current if r.category_id is None),
        "income_total": _money(income_total),
        "expense_total": _money(expense_total),
        "net_total": _money(income_total - expense_total),
        "average_expense": (
            _money(sum((_total(m) for m in earlier), ZERO) / len(earlier))
            if earlier
            else None
        ),
        "series": [
            {
                "month": _label(m),
                "income": _money(
                    _total(r for r in by_month[m] if r.kind == CategoryKind.INCOME)
                ),
                "expense": _money(
                    _total(r for r in by_month[m] if r.kind == CategoryKind.EXPENSE)
                ),
            }
            for m in (_shift(first, i) for i in range(SERIES_MONTHS))
        ],
        "categories": _categories(expenses, earlier),
        "places": _places(expenses),
        "recurring": recurring,
        "installments": [
            {**item, "amount": _money(item["amount"])} for item in installments
        ],
        "upcoming": _upcoming(user, selected, by_month, recurring, installments),
        "pace": pace
        and {
            **pace,
            "through": pace["through"].isoformat(),
            "left": _money(pace["left"]),
            "per_day": _money(pace["per_day"]),
            "to_come": _money(pace["to_come"]),
        },
        "alerts": [
            {
                **item,
                "amount": _money(item["amount"]),
                "previous": _money(item["previous"]) if item["previous"] else None,
                "date": item["date"].isoformat(),
            }
            for item in outlook.alerts(current, previous)
        ],
        "weeks": [
            {**item, "spent": _money(item["spent"])} for item in outlook.weeks(expenses)
        ],
        "accounts": [
            {**item, "spent": _money(item["spent"])}
            for item in outlook.by_account(current)
        ],
        "to_review": _to_review(expenses),
        "biggest": _movement(biggest) if biggest else None,
        "recent": [_movement(r) for r in current[:RECENT_COUNT]],
    }


def _upcoming(user, selected, by_month, recurring, installments) -> dict:
    """What is already spoken for next month, against what usually comes in."""
    repeating = sum((Decimal(item["amount"]) for item in recurring), ZERO)
    parts = sum((item["amount"] for item in installments), ZERO)

    income, source = _expected_income(user, selected, by_month)
    planned = _planned(user, outlook.next_month(selected), recurring)
    committed = repeating + parts + sum((row.amount for row in planned), ZERO)
    return {
        "month": _label(outlook.next_month(selected)),
        "recurring_total": _money(repeating),
        "installments_total": _money(parts),
        "committed": _money(committed),
        "income": _money(income) if income else None,
        "income_source": source,
        "planned": [
            {
                "id": str(row.id),
                "name": _title(row),
                "amount": _money(row.amount),
                "date": timezone.localtime(row.occurred_at).date().isoformat(),
                "set_aside": row.set_aside,
            }
            for row in planned
        ],
        "free": _money(income - committed) if income else None,
    }


def _set_aside(user, month: date) -> list:
    _, end = month_bounds(month)
    return list(
        Transaction.objects.filter(
            user=user,
            set_aside=True,
            occurred_at__date__gte=month,
            occurred_at__date__lte=end,
        ).order_by("occurred_at", "created_at")
    )


def _planned(user, month: date, recurring) -> list:
    """What the person already wrote down for a month still to come."""
    _, end = month_bounds(month)
    rows = Transaction.objects.filter(
        user=user,
        kind=CategoryKind.EXPENSE,
        original_description="",
        occurred_at__date__gte=month,
        occurred_at__date__lte=end,
        occurred_at__date__gt=timezone.localdate(),
    ).order_by("occurred_at", "created_at")
    # A bill that already repeats is counted once, among the recurring ones.
    repeating = {place_key(item["name"]) for item in recurring}
    return [
        row
        for row in rows
        if (row.set_aside or row.nature == TransactionNature.NORMAL)
        and place_key(_title(row)) not in repeating
    ]


def _to_review(expenses, limit=12) -> list[dict]:
    """Places still without a category, the costliest first, to ask about."""
    grouped: dict = defaultdict(list)
    for row in expenses:
        if not row.category_id:
            grouped[_place_key(row)].append(row)
    groups = sorted(grouped.values(), key=_total, reverse=True)[:limit]
    return [
        {
            "id": str(rows[0].id),
            "name": _title(rows[0]),
            "channel": describe(rows[0].original_description)[1],
            "count": len(rows),
            "total": _money(_total(rows)),
        }
        for rows in groups
    ]


def _expected_income(user, selected, by_month):
    """(value, where it came from): what the person said, else what came in."""
    if user.monthly_income:
        return user.monthly_income, "declared"
    incomes = [
        _total(r for r in by_month[m] if r.kind == CategoryKind.INCOME)
        for m in (_shift(selected, -i) for i in range(AVERAGE_MONTHS))
        if m in by_month
    ]
    incomes = [value for value in incomes if value > 0]
    if not incomes:
        return None, None
    return sum(incomes, ZERO) / len(incomes), "average"


def _default_month(months: list[date]) -> date:
    """The latest month that has movements: statements are usually of past months."""
    this_month = timezone.localdate().replace(day=1)
    past = [m for m in months if m <= this_month]
    return past[0] if past else this_month


def _categories(expenses, earlier) -> list[dict]:
    grouped: dict = defaultdict(list)
    for row in expenses:
        grouped[row.category_id].append(row)

    result = []
    for category_id, rows in grouped.items():
        average = None
        if earlier and category_id is not None:
            average = sum(
                (_total(r for r in m if r.category_id == category_id) for m in earlier),
                ZERO,
            ) / len(earlier)
        result.append(
            {
                "category_id": str(category_id) if category_id else None,
                "name": rows[0].category.name if category_id else UNCATEGORIZED,
                "spent": _money(_total(rows)),
                "count": len(rows),
                "average": _money(average) if average is not None else None,
            }
        )
    return sorted(result, key=lambda item: Decimal(item["spent"]), reverse=True)


def _places(expenses) -> list[dict]:
    grouped: dict = defaultdict(list)
    for row in expenses:
        grouped[_place_key(row)].append(row)
    ordered = sorted(grouped.values(), key=_total, reverse=True)
    return [
        {"name": _title(rows[0]), "total": _money(_total(rows)), "count": len(rows)}
        for rows in ordered[:TOP_PLACES]
    ]


def _recurring(by_month, selected: date) -> list[dict]:
    """Charges seen in at least two of the last three months at a similar value."""
    grouped: dict = defaultdict(lambda: defaultdict(list))
    for offset in range(AVERAGE_MONTHS):
        m = _shift(selected, -offset)
        for row in by_month.get(m, []):
            # Purchases in parts end; they are listed apart.
            if row.kind == CategoryKind.EXPENSE and not installment(_title(row)):
                grouped[_place_key(row)][m].append(row)

    result = []
    for per_month in grouped.values():
        # Frequent purchases at the same shop are not a commitment.
        if len(per_month) < 2 or any(len(rows) > 1 for rows in per_month.values()):
            continue
        rows = [month_rows[0] for month_rows in per_month.values()]
        usual = median(r.amount for r in rows)
        if any(abs(r.amount - usual) > usual * RECURRING_TOLERANCE for r in rows):
            continue
        latest = max(rows, key=lambda r: r.occurred_at)
        result.append(
            {
                "name": _title(latest),
                "amount": _money(latest.amount),
                "months": len(per_month),
                "day": latest.day.day,
            }
        )
    return sorted(result, key=lambda item: Decimal(item["amount"]), reverse=True)


def _movement(row) -> dict:
    return {
        "id": str(row.id),
        "title": _title(row),
        "category": row.category.name if row.category_id else None,
        "kind": row.kind,
        "amount": _money(row.amount),
        "date": row.day.isoformat(),
    }


def _title(row) -> str:
    return (
        row.note.strip()
        or row.original_description.strip()
        or (row.category.name if row.category_id else "Movimentação")
    )


def _place_key(row) -> str:
    return place_key(_title(row)) or str(row.id)


def _total(rows) -> Decimal:
    return sum((r.amount for r in rows), ZERO)


def _money(value: Decimal) -> str:
    return f"{value:.2f}"


def _label(month: date) -> str:
    return month.strftime("%Y-%m")


def _shift(month: date, delta: int) -> date:
    index = month.year * 12 + month.month - 1 + delta
    return date(index // 12, index % 12 + 1, 1)
