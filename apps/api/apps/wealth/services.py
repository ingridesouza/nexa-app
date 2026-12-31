"""Rules for money put aside and for the emergency reserve."""

from collections import defaultdict
from datetime import date, timedelta
from decimal import ROUND_UP, Decimal

from django.db import transaction as db_transaction
from django.db.models import Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone

from apps.finance.models import CategoryKind, Transaction, TransactionNature
from apps.finance.services import real_movements
from apps.finance.text import describe, fold, is_investment_move

from .history import earned_since, record_balance
from .models import Access, Investment, InvestmentMove, MoveKind, ReserveGoal
from .plan import monthly_to_reach, months_until, reserve_plan

ZERO = Decimal("0.00")
DEFAULT_MONTHS = 6
AVERAGE_MONTHS = 3
PENDING_SHOWN = 20
MOVES_SHOWN = 20
STALE_AFTER_DAYS = 30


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


@db_transaction.atomic
def create_investment(user, data: dict) -> Investment:
    investment = Investment.objects.create(
        user=user, balance_on=timezone.localdate(), **data
    )
    record_balance(investment)
    return investment


@db_transaction.atomic
def update_investment(
    investment: Investment, data: dict, correction: bool = False
) -> Investment:
    """A new balance counts as gain or loss unless it corrects a typing mistake."""
    before = investment.balance
    old_goal = investment.goal_amount
    replaced = "goal_amount" in data and data["goal_amount"] != old_goal
    if replaced and old_goal and max(before, data.get("balance", before)) >= old_goal:
        investment.goal_reached_amount = old_goal
    for field, value in data.items():
        setattr(investment, field, value)
    if "balance" in data:
        investment.balance_on = timezone.localdate()
    investment.save()
    if "balance" in data:
        record_balance(investment, None if correction else investment.balance - before)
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


def suggestions(user, lines: list[Transaction]) -> dict:
    """Where each waiting line probably belongs, judging by earlier answers."""
    same_text: dict = {}
    by_bank: dict = defaultdict(set)
    answered = (
        InvestmentMove.objects.filter(user=user, transaction__isnull=False)
        .select_related("transaction__account")
        .order_by("created_at")
    )
    for move in answered:
        key = _line_key(move.transaction)
        same_text[key] = move.investment_id
        by_bank[key[0]].add(move.investment_id)

    found = {}
    for line in lines:
        key = _line_key(line)
        only = by_bank.get(key[0], set())
        choice = same_text.get(key) or (next(iter(only)) if len(only) == 1 else None)
        if choice:
            found[line.id] = str(choice)
    return found


def _line_key(line: Transaction) -> tuple[str, str]:
    bank = bank_key(line.account.institution) if line.account else ""
    return bank, bank_key(describe(line.original_description)[0])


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


GOAL_STEPS = (3, 6, 12)


def _next_goals(target: Decimal) -> list[str]:
    """Round amounts to offer once a goal is reached."""
    hundred = Decimal("100")
    return [
        money((target * factor / hundred).to_integral_value(ROUND_UP) * hundred)
        for factor in (Decimal("1.5"), Decimal("2"))
    ]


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

    # A reached goal gives way to the next size, and stays listed as done.
    sizes = set(GOAL_STEPS) | ({months} if source == "months" else set())
    steps = [(size, expense * size) for size in sorted(sizes)] if expense else []
    achieved = [(size, value) for size, value in steps if saved >= value]
    active_months = months if source == "months" else None
    advanced = False
    if target and saved >= target:
        if source == "chosen":
            achieved = sorted([*achieved, (None, target)], key=lambda item: item[1])
        above = [step for step in steps if step[1] > saved]
        if above:
            active_months, target = above[0]
            advanced = True

    missing = max(ZERO, target - saved) if target else None
    not_at_once = sum(
        (i.balance for i in kept if i.access in (Access.DAYS, Access.LOCKED)), ZERO
    )

    return {
        "plan": reserve_plan(missing, moves, user.monthly_income, expense),
        "not_at_once": money(not_at_once),
        "unknown_access": sum(1 for i in kept if not i.access),
        "months": months,
        "active_months": active_months,
        "advanced": advanced,
        "achieved": [
            {"months": size, "amount": money(value)} for size, value in achieved
        ],
        "target": money(target) if target else None,
        "target_source": source,
        "monthly_expense": money(expense) if expense else None,
        "saved": money(saved),
        "missing": money(missing) if target else None,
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


def _goal_data(investment: Investment) -> dict | None:
    target = investment.goal_amount
    if not target:
        return None
    missing = max(ZERO, target - investment.balance)
    day = investment.goal_on
    ahead = bool(day) and day > timezone.localdate()
    return {
        "amount": money(target),
        "date": day.isoformat() if day else None,
        "missing": money(missing),
        "percent": min(100, int(investment.balance * 100 / target)),
        "reached": missing == 0,
        "previous": (
            money(investment.goal_reached_amount)
            if investment.goal_reached_amount
            else None
        ),
        "next": _next_goals(target) if missing == 0 else [],
        "overdue": bool(day) and not ahead and missing > 0,
        "monthly": (
            money(monthly_to_reach(missing, months_until(day)))
            if ahead and missing > 0
            else None
        ),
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
        "stale": (timezone.localdate() - investment.balance_on).days > STALE_AFTER_DAYS,
        "access": investment.access,
        "access_label": investment.get_access_display() if investment.access else None,
        "goal_amount": (
            money(investment.goal_amount) if investment.goal_amount else None
        ),
        "goal_on": investment.goal_on.isoformat() if investment.goal_on else None,
        "goal": _goal_data(investment),
        "earned_12m": money(earned_since(investment)),
    }
