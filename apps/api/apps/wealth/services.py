"""Rules for money put aside and for the emergency reserve."""

from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal

from django.db import transaction as db_transaction
from django.db.models import Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone

from apps.finance.models import CategoryKind, Transaction, TransactionNature
from apps.finance.services import real_movements
from apps.finance.text import fold, is_investment_move

from .models import Investment, InvestmentMove, MoveKind, ReserveGoal

ZERO = Decimal("0.00")
DEFAULT_MONTHS = 6
AVERAGE_MONTHS = 3
PENDING_SHOWN = 20
MOVES_SHOWN = 20


class NotEnoughSaved(Exception):
    def __init__(self, available: Decimal):
        super().__init__(f"Only {available} there.")
        self.available = available


class AlreadyExplained(Exception):
    pass


class NotAnInvestmentLine(Exception):
    pass


def money(value: Decimal) -> str:
    return f"{value:.2f}"


def bank_key(name: str) -> str:
    """The same bank written in different ways is still one bank."""
    return " ".join(fold(name).split())


def create_investment(user, data: dict) -> Investment:
    return Investment.objects.create(user=user, balance_on=timezone.localdate(), **data)


def update_investment(investment: Investment, data: dict) -> Investment:
    if "balance" in data:
        investment.balance_on = timezone.localdate()
    for field, value in data.items():
        setattr(investment, field, value)
    investment.save()
    return investment


@db_transaction.atomic
def register_move(
    user,
    investment: Investment,
    kind: str,
    amount: Decimal,
    day: date,
    category=None,
    note: str = "",
    line: Transaction | None = None,
) -> InvestmentMove:
    investment = Investment.objects.select_for_update().get(pk=investment.pk, user=user)
    effect = ZERO
    if day >= investment.balance_on:
        effect = amount if kind == MoveKind.DEPOSIT else -amount
        if investment.balance + effect < 0:
            # A statement line happened; what was typed may have missed the yield.
            if line is None:
                raise NotEnoughSaved(investment.balance)
            effect = -investment.balance
        investment.balance += effect
        investment.save(update_fields=["balance", "updated_at"])
    return InvestmentMove.objects.create(
        user=user,
        investment=investment,
        kind=kind,
        amount=amount,
        occurred_on=day,
        category=category if kind == MoveKind.WITHDRAWAL else None,
        note=note,
        transaction=line,
        effect=effect,
    )


@db_transaction.atomic
def delete_move(move: InvestmentMove) -> None:
    investment = Investment.objects.select_for_update().get(pk=move.investment_id)
    investment.balance = max(ZERO, investment.balance - move.effect)
    investment.save(update_fields=["balance", "updated_at"])
    move.delete()


def pending_lines(user) -> list[Transaction]:
    """Statement lines of money saved or taken back, not yet tied to a place."""
    rows = (
        Transaction.objects.filter(
            user=user,
            nature=TransactionNature.TRANSFER,
            investment_move__isnull=True,
        )
        .select_related("account")
        .order_by("-occurred_at")
    )
    return [r for r in rows if is_investment_move(r.original_description)]


def explain_line(
    user, line: Transaction, investment: Investment, category=None
) -> InvestmentMove:
    if not is_investment_move(line.original_description):
        raise NotAnInvestmentLine
    if InvestmentMove.objects.filter(transaction=line).exists():
        raise AlreadyExplained
    kind = (
        MoveKind.DEPOSIT if line.kind == CategoryKind.EXPENSE else MoveKind.WITHDRAWAL
    )
    return register_move(
        user, investment, kind, line.amount, line.day, category, line=line
    )


def monthly_expense(user) -> Decimal | None:
    """What a month usually costs, from the last months that have spending."""
    totals = list(
        real_movements(Transaction.objects.filter(user=user, kind=CategoryKind.EXPENSE))
        .annotate(month=TruncMonth("occurred_at"))
        .values("month")
        .annotate(total=Sum("amount"))
        .order_by("-month")[: AVERAGE_MONTHS + 1]
    )
    today = timezone.localdate()
    # The month that is running is not over, so it would pull the average down.
    complete = [
        row
        for row in totals
        if (row["month"].year, row["month"].month) != (today.year, today.month)
    ]
    chosen = (complete or totals)[:AVERAGE_MONTHS]
    if not chosen:
        return None
    return (sum((r["total"] for r in chosen), ZERO) / len(chosen)).quantize(ZERO)


def set_reserve_goal(user, months: int | None, amount: Decimal | None) -> ReserveGoal:
    """A value wins over months; choosing months drops the value."""
    goal, _ = ReserveGoal.objects.get_or_create(user=user)
    if months is not None:
        goal.months = months
        goal.amount = None
    if amount is not None:
        goal.amount = amount
    goal.save()
    return goal


def reserve_status(user, investments: list[Investment]) -> dict:
    goal = ReserveGoal.objects.filter(user=user).first()
    months = goal.months if goal else DEFAULT_MONTHS
    expense = monthly_expense(user)
    if goal and goal.amount:
        target, source = goal.amount, "chosen"
    elif expense:
        target, source = expense * months, "months"
    else:
        target, source = None, None

    kept = [i for i in investments if i.is_reserve]
    saved = sum((i.balance for i in kept), ZERO)
    moves = list(
        InvestmentMove.objects.filter(
            user=user, investment__is_reserve=True
        ).select_related("category", "investment")
    )
    since = timezone.localdate() - timedelta(days=365)
    recent = [m for m in moves if m.occurred_on >= since]
    withdrawals = [m for m in recent if m.kind == MoveKind.WITHDRAWAL]

    by_category: dict = defaultdict(lambda: [ZERO, 0])
    for move in withdrawals:
        entry = by_category[move.category.name if move.category else "Sem categoria"]
        entry[0] += move.amount
        entry[1] += 1

    return {
        "months": months,
        "target": money(target) if target else None,
        "target_source": source,
        "monthly_expense": money(expense) if expense else None,
        "saved": money(saved),
        "missing": money(max(ZERO, target - saved)) if target else None,
        "percent": min(100, int(saved * 100 / target)) if target else None,
        "reached": bool(target) and saved >= target,
        "covers_months": f"{saved / expense:.1f}" if expense else None,
        "places": len(kept),
        "withdrawn_12m": money(sum((m.amount for m in withdrawals), ZERO)),
        "deposited_12m": money(
            sum((m.amount for m in recent if m.kind == MoveKind.DEPOSIT), ZERO)
        ),
        "withdrawals_by_category": [
            {"name": name, "total": money(total), "count": count}
            for name, (total, count) in sorted(
                by_category.items(), key=lambda pair: -pair[1][0]
            )
        ],
        "moves": [move_data(m) for m in moves[:MOVES_SHOWN]],
    }


def move_data(move: InvestmentMove) -> dict:
    return {
        "id": str(move.id),
        "kind": move.kind,
        "amount": money(move.amount),
        "date": move.occurred_on.isoformat(),
        "investment": move.investment.name,
        "category": move.category.name if move.category else None,
        "note": move.note,
    }


def investment_data(investment: Investment) -> dict:
    return {
        "id": str(investment.id),
        "name": investment.name,
        "institution": investment.institution,
        "type": investment.type,
        "type_label": investment.get_type_display(),
        "is_reserve": investment.is_reserve,
        "balance": money(investment.balance),
        "balance_on": investment.balance_on.isoformat(),
    }
