"""What a month says about the next one, and what deserves a second look."""

from calendar import monthrange
from collections import defaultdict
from datetime import date
from decimal import Decimal

from .models import CategoryKind
from .text import installment, place_key, without_installment

ZERO = Decimal("0.00")
# A rise smaller than this is rounding; a bigger one than the ceiling is
# another purchase, not the same subscription getting more expensive.
RISE_FLOOR = Decimal("0.05")
RISE_CEILING = Decimal("0.60")


def open_installments(rows) -> list[dict]:
    """Purchases still being paid, from the parts printed on recent months."""
    latest: dict = {}
    for row in rows:
        parts = installment(row.original_description or row.note)
        if row.kind != CategoryKind.EXPENSE or not parts:
            continue
        current, total = parts
        title = row.note or row.original_description
        key = (place_key(title), total, row.amount)
        if key not in latest or current > latest[key]["current"]:
            latest[key] = {
                "name": without_installment(title),
                "amount": row.amount,
                "current": current,
                "total": total,
            }
    return sorted(
        (item for item in latest.values() if item["current"] < item["total"]),
        key=lambda item: item["amount"],
        reverse=True,
    )


def alerts(current, previous) -> list[dict]:
    """Charges that repeat on the same day, and ones that got more expensive."""
    found = []

    same_day: dict = defaultdict(list)
    for row in current:
        key = place_key(row.note or row.original_description)
        if row.kind == CategoryKind.EXPENSE and key:
            same_day[(key, row.amount, row.day)].append(row)
    for (_, amount, day), rows in same_day.items():
        if len(rows) > 1:
            found.append(
                {
                    "type": "duplicate",
                    "name": rows[0].note or rows[0].original_description,
                    "amount": amount,
                    "previous": None,
                    "times": len(rows),
                    "date": day,
                }
            )

    before = _single_charges(previous)
    for key, row in _single_charges(current).items():
        old = before.get(key)
        if old and RISE_FLOOR <= (row.amount - old.amount) / old.amount <= RISE_CEILING:
            found.append(
                {
                    "type": "increase",
                    "name": row.note or row.original_description,
                    "amount": row.amount,
                    "previous": old.amount,
                    "times": 1,
                    "date": row.day,
                }
            )
    return found


def weeks(expenses) -> list[dict]:
    """Spending in blocks of seven days, so the shape of the month shows."""
    totals = [ZERO] * 5
    for row in expenses:
        totals[(row.day.day - 1) // 7] += row.amount
    labels = ["1 a 7", "8 a 14", "15 a 21", "22 a 28", "29 ao fim"]
    return [
        {"label": label, "spent": total}
        for label, total in zip(labels, totals, strict=False)
    ]


def by_account(rows) -> list[dict]:
    grouped: dict = defaultdict(lambda: {"spent": ZERO, "count": 0})
    for row in rows:
        if row.kind != CategoryKind.EXPENSE or not row.account_id:
            continue
        entry = grouped[row.account_id]
        entry["name"] = row.account.institution or row.account.name
        entry["type"] = row.account.type
        entry["spent"] += row.amount
        entry["count"] += 1
    return sorted(grouped.values(), key=lambda item: item["spent"], reverse=True)


# With less than this many days, one large bill would pass for a daily habit.
MIN_DAYS_FOR_PACE = 7


def pace(
    today: date, expenses, income, recurring, installments, planned=()
) -> dict | None:
    """How much can still be spent per day in the month that is running.

    Bills that usually arrive and have not yet are set aside first. The result
    is only as recent as the last movement, so that date goes along with it.
    """
    spent = [row for row in expenses if row.day <= today]
    if not spent or not income:
        return None

    expected: dict = {}
    for item in [*recurring, *installments]:
        expected[place_key(item["name"])] = Decimal(item["amount"])
    arrived = {place_key(row.note or row.original_description) for row in spent}
    # What was written down for later, or to be set aside, is spoken for.
    for name, _amount in planned:
        expected.pop(place_key(name), None)
    to_come = sum((v for key, v in expected.items() if key not in arrived), ZERO)
    to_come += sum((amount for _name, amount in planned), ZERO)

    total = sum((row.amount for row in spent), ZERO)
    left = income - total - to_come
    days_in_month = monthrange(today.year, today.month)[1]
    days_left = days_in_month - today.day + 1
    through = max(row.day for row in spent)

    runs_out_day = None
    everyday = sum(
        (
            row.amount
            for row in spent
            if place_key(row.note or row.original_description) not in expected
        ),
        ZERO,
    )
    if left > 0 and everyday > 0 and through.day >= MIN_DAYS_FOR_PACE:
        lasts = int(left / (everyday / through.day))
        if lasts < days_left:
            runs_out_day = today.day + lasts

    pending = [
        item
        for item in recurring
        if item["day"] >= today.day and place_key(item["name"]) not in arrived
    ]

    return {
        "next_bill": min(pending, key=lambda item: item["day"], default=None),
        "through": through,
        "left": left,
        "per_day": max(left, ZERO) / days_left,
        "days_left": days_left,
        "last_day": days_in_month,
        "to_come": to_come,
        "runs_out_day": runs_out_day,
    }


def next_month(month: date) -> date:
    return date(month.year + month.month // 12, month.month % 12 + 1, 1)


def _single_charges(rows) -> dict:
    """Places charged exactly once in the month, the shape of a subscription."""
    grouped: dict = defaultdict(list)
    for row in rows:
        description = row.note or row.original_description
        if row.kind == CategoryKind.EXPENSE and not installment(description):
            grouped[place_key(description)].append(row)
    return {key: items[0] for key, items in grouped.items() if key and len(items) == 1}
