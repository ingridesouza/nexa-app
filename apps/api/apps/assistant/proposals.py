"""The changes the assistant can suggest.

`draft` validates what the model asked for and writes the card the user sees.
`apply` runs it after the user's tap, re-checking ownership at that moment.
"""

from collections import Counter
from dataclasses import dataclass
from datetime import datetime, time
from decimal import Decimal

from django.db import transaction as db_transaction
from django.utils import timezone

from apps.core.redact import redact
from apps.finance.duplicates import Incoming, already_recorded
from apps.finance.models import CategoryKind, Transaction, TransactionNature
from apps.finance.services import upsert_budget
from apps.imports import preview
from apps.imports.services import save_statement
from apps.users.models import BRAZIL_STATES, FinancialGoal, ReminderFrequency

from . import savings, validation
from .categories import find_category, get_or_create_category
from .errors import ToolError
from .formatting import br_date, brl
from .models import ActionKind

MAX_ITEMS = 30
MAX_CATEGORIZED = 300
KINDS = [CategoryKind.INCOME.value, CategoryKind.EXPENSE.value]
# Money going to savings or to another account of the person: not spending.
SET_ASIDE = "SET_ASIDE"


@dataclass
class Draft:
    kind: str
    payload: dict
    title: str
    lines: list[str]


def _plural(count: int, one: str, many: str) -> str:
    return f"{count} {one if count == 1 else many}"


def _transactions(user, data: dict) -> Draft:
    rows, lines = [], []
    for item in validation.items(data.get("items"), MAX_ITEMS):
        kind = validation.choice(item.get("kind"), [*KINDS, SET_ASIDE])
        set_aside = kind == SET_ASIDE
        kind = CategoryKind.EXPENSE.value if set_aside else kind
        row = {
            "set_aside": set_aside,
            "date": validation.day(item.get("date")).isoformat(),
            "amount": str(validation.amount(item.get("amount"))),
            "kind": kind,
            "description": validation.text(item.get("description"), 255),
            "category": (
                None
                if set_aside
                else validation.text(item.get("category"), 60, required=False)
            ),
            "is_another_one": bool(item.get("is_another_one")),
        }
        rows.append(row)
        flow = "entrada" if kind == CategoryKind.INCOME else "saída"
        flow = "para guardar, não é gasto" if set_aside else flow
        lines.append(
            f"{br_date(validation.day(row['date']))} · {row['description']} · "
            f"{brl(Decimal(row['amount']))} ({flow})"
            + (f" · {row['category']}" if row["category"] else "")
        )
    repeated = [
        f"{br_date(validation.day(row['date']))} {row['description']} "
        f"{brl(Decimal(row['amount']))}"
        for row, existing in zip(rows, _already_there(user, rows), strict=False)
        if existing and not row["is_another_one"]
    ]
    if repeated:
        raise ToolError(
            f"Already recorded: {'; '.join(repeated)}. Tell the person and leave "
            "it out; only if they say it is a different one, send it again with "
            "is_another_one true."
        )
    title = "Registrar " + _plural(len(rows), "movimentação", "movimentações")
    return Draft(ActionKind.ADD_TRANSACTIONS, {"items": rows}, title, lines)


def _already_there(user, rows: list[dict]):
    return already_recorded(
        user,
        [
            Incoming(
                kind=row["kind"],
                amount=Decimal(row["amount"]),
                day=validation.day(row["date"]),
                description=row["description"],
                from_bank=False,
            )
            for row in rows
        ],
    )


def _categories(user, data: dict) -> Draft:
    groups, lines, seen = [], [], set()
    for group in validation.items(data.get("groups"), MAX_ITEMS):
        name = validation.text(group.get("category"), 60)
        ids = [
            validation.identifier(value)
            for value in validation.items(group.get("transaction_ids"), MAX_CATEGORIZED)
        ]
        if seen.intersection(ids):
            raise ToolError("A transaction appears in two categories.")
        seen.update(ids)
        if len(seen) > MAX_CATEGORIZED:
            raise ToolError(f"At most {MAX_CATEGORIZED} transactions per proposal.")

        found = list(Transaction.objects.filter(user=user, id__in=ids))
        if len(found) != len(set(ids)):
            raise ToolError("Some transaction ids do not exist.")
        if len({t.kind for t in found}) > 1:
            raise ToolError("A category cannot mix income and expenses.")
        kind = found[0].kind
        exists = find_category(user, name, kind)
        name = exists.name if exists else name
        groups.append(
            {"category": name, "kind": kind, "ids": [str(t.id) for t in found]}
        )

        examples = [
            redact(word)
            for word, _count in Counter(
                t.original_description or t.note for t in found
            ).most_common(2)
            if word
        ]
        total = sum((t.amount for t in found), Decimal("0.00"))
        lines.append(
            f"{name}{'' if exists else ' (categoria nova)'}: "
            f"{_plural(len(found), 'movimentação', 'movimentações')}, {brl(total)}"
            + (f" — ex.: {'; '.join(e[:40] for e in examples)}" if examples else "")
        )
    title = "Organizar " + _plural(len(seen), "movimentação", "movimentações")
    return Draft(ActionKind.SET_CATEGORIES, {"groups": groups}, title, lines)


def _budgets(user, data: dict) -> Draft:
    month = validation.month(data.get("month"))
    budgets, lines = [], []
    for item in validation.items(data.get("budgets"), MAX_ITEMS):
        name = validation.text(item.get("category"), 60, required=False)
        limit = validation.amount(item.get("limit_amount"))
        if name:
            exists = find_category(user, name, CategoryKind.EXPENSE)
            name = exists.name if exists else name
        budgets.append({"category": name, "limit_amount": str(limit)})
        lines.append(f"{name or 'Total do mês'}: até {brl(limit)}")
    title = f"Definir limites para {month:%m/%Y}"
    payload = {"month": month.strftime("%Y-%m"), "budgets": budgets}
    return Draft(ActionKind.SET_BUDGETS, payload, title, lines)


def _profile(user, data: dict) -> Draft:
    changes, lines = {}, []
    if data.get("monthly_income") is not None:
        value = validation.amount(data["monthly_income"])
        if value > Decimal("99999999.99"):
            raise ToolError("Income is too large.")
        changes["monthly_income"] = str(value)
        lines.append(f"Renda mensal: {brl(value)}")
    if data.get("goals") is not None:
        goals = [
            validation.choice(goal, FinancialGoal.values)
            for goal in validation.items(data["goals"], len(FinancialGoal.values))
        ]
        changes["financial_goals"] = list(dict.fromkeys(goals))
        labels = [FinancialGoal(g).label for g in changes["financial_goals"]]
        lines.append(f"Objetivos: {', '.join(labels)}")
    if data.get("reminder_frequency") is not None:
        value = validation.choice(data["reminder_frequency"], ReminderFrequency.values)
        changes["reminder_frequency"] = value
        lines.append(f"Lembretes: {ReminderFrequency(value).label}")
    for field, label, limit in (("city", "Cidade", 100), ("nickname", "Apelido", 30)):
        if data.get(field) is not None:
            changes[field] = validation.text(data[field], limit)
            lines.append(f"{label}: {changes[field]}")
    if data.get("state") is not None:
        changes["state"] = validation.choice(data["state"], BRAZIL_STATES)
        lines.append(f"Estado: {changes['state']}")
    if not changes:
        raise ToolError("Nothing to change.")
    return Draft(ActionKind.UPDATE_PROFILE, changes, "Atualizar seu perfil", lines)


_DRAFTERS = {
    "propose_transactions": _transactions,
    "propose_categories": _categories,
    "propose_budgets": _budgets,
    "propose_profile_update": _profile,
    "propose_investment": lambda user, data: Draft(
        *savings.draft_investment(user, data)
    ),
    "propose_investment_move": lambda user, data: Draft(
        *savings.draft_move(user, data)
    ),
    "propose_reserve_goal": lambda user, data: Draft(*savings.draft_goal(user, data)),
}


def is_proposal(tool_name: str) -> bool:
    return tool_name in _DRAFTERS


def draft(user, tool_name: str, data: dict) -> Draft:
    return _DRAFTERS[tool_name](user, data)


@db_transaction.atomic
def apply(user, kind: str, payload: dict):
    """Returns the import when a statement was saved."""
    if kind == ActionKind.IMPORT_STATEMENT:
        return save_statement(user, *preview.unpack(payload))
    if kind == ActionKind.ADD_TRANSACTIONS:
        # Checked again: it may have arrived since the card was shown.
        there = _already_there(user, payload["items"])
        for row, existing in zip(payload["items"], there, strict=False):
            if existing and not row.get("is_another_one"):
                continue
            category = (
                get_or_create_category(user, row["category"], row["kind"])
                if row["category"]
                else None
            )
            Transaction.objects.create(
                user=user,
                kind=row["kind"],
                amount=Decimal(row["amount"]),
                category=category,
                note=row["description"],
                set_aside=row.get("set_aside", False),
                nature=(
                    TransactionNature.TRANSFER
                    if row.get("set_aside")
                    else TransactionNature.NORMAL
                ),
                occurred_at=timezone.make_aware(
                    datetime.combine(validation.day(row["date"]), time(12))
                ),
            )
    elif kind == ActionKind.SET_CATEGORIES:
        for group in payload["groups"]:
            category = get_or_create_category(user, group["category"], group["kind"])
            Transaction.objects.filter(user=user, id__in=group["ids"]).update(
                category=category, updated_at=timezone.now()
            )
    elif kind == ActionKind.SET_BUDGETS:
        month = validation.month(payload["month"])
        for item in payload["budgets"]:
            category = (
                get_or_create_category(user, item["category"], CategoryKind.EXPENSE)
                if item["category"]
                else None
            )
            upsert_budget(user, category, month, Decimal(item["limit_amount"]))
    elif kind == ActionKind.SAVE_INVESTMENT:
        savings.apply_investment(user, payload)
    elif kind == ActionKind.INVESTMENT_MOVE:
        savings.apply_move(user, payload)
    elif kind == ActionKind.SET_RESERVE_GOAL:
        savings.apply_goal(user, payload)
    elif kind == ActionKind.UPDATE_PROFILE:
        for field, value in payload.items():
            setattr(user, field, value)
        user.save(update_fields=[*payload.keys(), "updated_at"])
    else:  # pragma: no cover - kinds are a closed list
        raise ToolError("Unknown action.")
