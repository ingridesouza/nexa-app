"""One view per bank: its account, its cards, what is kept there and what moved."""

from datetime import date
from decimal import Decimal

from django.utils import timezone

from apps.finance.models import Account, AccountType, CategoryKind, Transaction
from apps.finance.services import month_bounds
from apps.finance.text import describe
from apps.imports.models import BalanceCheckpoint

from .models import Investment
from .services import ZERO, bank_key, investment_data, money

MOVEMENT_LIMIT = 300


def _groups(user) -> dict:
    """{bank key: {"name", "accounts", "investments"}} for one person."""
    groups: dict = {}

    def group(name: str) -> dict:
        return groups.setdefault(
            bank_key(name), {"name": name, "accounts": [], "investments": []}
        )

    for account in Account.objects.filter(user=user, is_active=True).order_by(
        "type", "external_ref"
    ):
        group(account.institution or account.name)["accounts"].append(account)
    for investment in Investment.objects.filter(user=user):
        group(investment.institution)["investments"].append(investment)
    return groups


def _rows(user, accounts, month: date):
    first, last = month_bounds(month)
    return Transaction.objects.filter(
        user=user,
        account__in=accounts,
        occurred_at__date__gte=first,
        occurred_at__date__lte=last,
    )


def _latest_month(user, accounts) -> date:
    today = timezone.localdate()
    months = [
        m
        for m in Transaction.objects.filter(user=user, account__in=accounts).dates(
            "occurred_at", "month", order="DESC"
        )
        if m <= today
    ]
    return months[0] if months else today.replace(day=1)


def _account_data(account: Account, rows) -> dict:
    mine = [r for r in rows if r.account_id == account.id]

    def total(kind: str) -> Decimal:
        # Saving money or paying the card bill is not spending.
        return sum(
            (r.amount for r in mine if r.kind == kind and r.nature == "NORMAL"), ZERO
        )

    checkpoint = None
    if account.type == AccountType.CHECKING:
        checkpoint = (
            BalanceCheckpoint.objects.filter(account=account)
            .order_by("-checkpoint_date", "-created_at")
            .first()
        )
    return {
        "id": str(account.id),
        "type": account.type,
        "ending": account.external_ref or None,
        "spent": money(total(CategoryKind.EXPENSE)),
        "received": money(total(CategoryKind.INCOME)),
        "balance": money(checkpoint.statement_balance) if checkpoint else None,
        "balance_on": checkpoint.checkpoint_date.isoformat() if checkpoint else None,
    }


def bank_list(user, month: date | None = None) -> list[dict]:
    result = []
    for group in _groups(user).values():
        accounts = group["accounts"]
        chosen = month or _latest_month(user, accounts)
        rows = list(_rows(user, accounts, chosen))
        result.append(
            {
                "name": group["name"],
                "month": f"{chosen:%Y-%m}",
                "accounts": [_account_data(a, rows) for a in accounts],
                "invested": money(sum((i.balance for i in group["investments"]), ZERO)),
            }
        )
    return sorted(result, key=lambda item: item["name"])


def bank_detail(user, name: str, month: date | None = None) -> dict | None:
    group = _groups(user).get(bank_key(name))
    if not group:
        return None
    accounts = group["accounts"]
    chosen = month or _latest_month(user, accounts)
    rows = list(
        _rows(user, accounts, chosen)
        .select_related("category")
        .order_by("-occurred_at", "-created_at")
    )
    months = Transaction.objects.filter(user=user, account__in=accounts).dates(
        "occurred_at", "month", order="DESC"
    )
    return {
        "name": group["name"],
        "month": f"{chosen:%Y-%m}",
        "months": [f"{m:%Y-%m}" for m in months],
        "accounts": [_account_data(a, rows) for a in accounts],
        "investments": [investment_data(i) for i in group["investments"]],
        "invested": money(sum((i.balance for i in group["investments"]), ZERO)),
        "movements": [
            {
                "id": str(r.id),
                "account_id": str(r.account_id),
                "title": r.note.strip()
                or describe(r.original_description)[0]
                or "Movimentação",
                "category": r.category.name if r.category else None,
                "kind": r.kind,
                "amount": money(r.amount),
                "date": r.day.isoformat(),
                "is_transfer": r.nature != "NORMAL",
            }
            for r in rows[:MOVEMENT_LIMIT]
        ],
    }
