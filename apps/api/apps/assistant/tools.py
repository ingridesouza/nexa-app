"""What the model can call: reads run at once, writes only become cards.

Every query is filtered by the user the server authenticated; the model never
receives or chooses a user id.
"""

import json
from decimal import Decimal

from django.db.models import Q
from django.utils import timezone

from apps.core.redact import redact
from apps.finance.models import CategoryKind, Transaction, TransactionNature
from apps.finance.services import (
    get_budget_progress,
    get_month_summary,
    list_categories,
    month_bounds,
)
from apps.imports.models import Import, ImportStatus
from apps.users.models import BRAZIL_STATES, FinancialGoal, ReminderFrequency
from apps.wealth.models import Access, InvestmentType, MoveKind

from . import proposals, savings, validation
from .errors import ToolError

MAX_ROWS = 300


def _money(value: Decimal) -> str:
    return f"{value:.2f}"


def _month_summary(user, data: dict) -> dict:
    month = validation.month(data.get("month") or f"{timezone.localdate():%Y-%m}")
    start, end = month_bounds(month)
    rows = Transaction.objects.filter(
        user=user, occurred_at__date__gte=start, occurred_at__date__lte=end
    ).select_related("category")

    by_category: dict = {}
    transfers = Decimal("0.00")
    for row in rows:
        if row.nature != TransactionNature.NORMAL:
            transfers += row.amount
            continue
        key = (row.category.name if row.category else "Sem categoria", row.kind)
        total, count = by_category.get(key, (Decimal("0.00"), 0))
        by_category[key] = (total + row.amount, count + 1)

    months = Transaction.objects.filter(user=user).dates("occurred_at", "month")
    return {
        "month": f"{month:%Y-%m}",
        **get_month_summary(user, start, end),
        "by_category": [
            {
                "category": name,
                "kind": kind,
                "total": _money(total),
                "count": count,
            }
            for (name, kind), (total, count) in sorted(
                by_category.items(), key=lambda pair: -pair[1][0]
            )
        ],
        "transfers_between_own_accounts_not_counted": _money(transfers),
        "months_with_data": [f"{m:%Y-%m}" for m in months][-24:],
    }


def _search_transactions(user, data: dict) -> dict:
    query = Transaction.objects.filter(user=user).select_related("category", "account")
    if data.get("start_date"):
        query = query.filter(occurred_at__date__gte=validation.day(data["start_date"]))
    if data.get("end_date"):
        query = query.filter(occurred_at__date__lte=validation.day(data["end_date"]))
    if data.get("text"):
        words = validation.text(data["text"], 80)
        query = query.filter(
            Q(original_description__icontains=words) | Q(note__icontains=words)
        )
    if data.get("kind"):
        query = query.filter(kind=validation.choice(data["kind"], CategoryKind.values))
    if data.get("only_without_category"):
        query = query.filter(category__isnull=True, nature=TransactionNature.NORMAL)
    if data.get("import_id"):
        query = query.filter(import_batch_id=validation.identifier(data["import_id"]))

    rows = list(query.order_by("-occurred_at"))
    normal = [r for r in rows if r.nature == TransactionNature.NORMAL]

    def total(kind: str) -> str:
        return _money(sum((r.amount for r in normal if r.kind == kind), Decimal("0")))

    return {
        "total_matches": len(rows),
        "total_income": total(CategoryKind.INCOME),
        "total_expense": total(CategoryKind.EXPENSE),
        "returned": min(len(rows), MAX_ROWS),
        "transactions": [
            {
                "id": str(r.id),
                "date": timezone.localtime(r.occurred_at).date().isoformat(),
                "description": redact(r.original_description or r.note)[:80],
                "kind": r.kind,
                "amount": _money(r.amount),
                "category": r.category.name if r.category else None,
                "account": r.account.institution if r.account else None,
                "is_own_transfer": r.nature == TransactionNature.TRANSFER,
            }
            for r in rows[:MAX_ROWS]
        ],
    }


def _budgets(user, data: dict) -> dict:
    month = validation.month(data.get("month") or f"{timezone.localdate():%Y-%m}")
    return get_budget_progress(user, month)


def _profile(user, data: dict) -> dict:
    income = user.monthly_income
    return {
        "first_name": (user.nickname or user.full_name or "").split(" ")[0],
        "monthly_income": _money(income) if income is not None else None,
        "goals": user.financial_goals,
        "reminder_frequency": user.reminder_frequency or None,
        "city": user.city or None,
        "state": user.state or None,
    }


def _categories(user, data: dict) -> dict:
    return {
        "categories": [{"name": c.name, "kind": c.kind} for c in list_categories(user)]
    }


def _imports(user, data: dict) -> dict:
    done = (
        Import.objects.filter(user=user, status=ImportStatus.DONE)
        .select_related("account")
        .order_by("-created_at")[:20]
    )
    return {
        "imports": [
            {
                "id": str(i.id),
                "bank": i.bank_name or i.account.institution,
                "account_type": i.account.type,
                "period_start": i.period_start and i.period_start.isoformat(),
                "period_end": i.period_end and i.period_end.isoformat(),
                "new_transactions": i.new_count,
                "balance_does_not_match": i.needs_review,
            }
            for i in done
        ]
    }


_READERS = {
    "get_month_summary": _month_summary,
    "search_transactions": _search_transactions,
    "get_budgets": _budgets,
    "get_profile": _profile,
    "list_categories": _categories,
    "list_imports": _imports,
    "get_savings": savings.read,
}


def run(user, name: str, data: dict, drafts: list) -> str:
    """Runs one tool call. Proposals are only collected, never applied."""
    if not isinstance(data, dict):
        raise ToolError("Invalid input.")
    if name in _READERS:
        return json.dumps(_READERS[name](user, data), ensure_ascii=False)
    if proposals.is_proposal(name):
        drafts.append(proposals.draft(user, name, data))
        return (
            "A card is now on screen for the user to approve or refuse. "
            "Nothing has been changed yet."
        )
    raise ToolError(f"Unknown tool: {name}.")


def _read_tool(name: str, description: str, properties: dict | None = None) -> dict:
    return {
        "name": name,
        "description": description,
        "input_schema": {"type": "object", "properties": properties or {}},
    }


def _object(properties: dict) -> dict:
    return {
        "type": "object",
        "properties": properties,
        "required": list(properties),
        "additionalProperties": False,
    }


def _write_tool(name: str, description: str, properties: dict) -> dict:
    return {
        "name": name,
        "description": description,
        "strict": True,
        "input_schema": _object(properties),
    }


def _nullable(schema: dict) -> dict:
    return {"anyOf": [schema, {"type": "null"}]}


_STRING = {"type": "string"}
_MONTH = {"type": "string", "description": "YYYY-MM. Defaults to the current month."}
_KIND = {"type": "string", "enum": list(CategoryKind.values)}
_AMOUNT = {"type": "string", "description": "Positive decimal, e.g. '35.90'."}

TOOLS = [
    _read_tool(
        "get_month_summary",
        "Totals and spending by category for one month, and which months have "
        "data. Call it before talking about a month.",
        {"month": _MONTH},
    ),
    _read_tool(
        "search_transactions",
        "Lists movements, newest first, with filters. Returns ids needed to "
        "categorize them.",
        {
            "start_date": {"type": "string", "description": "YYYY-MM-DD"},
            "end_date": {"type": "string", "description": "YYYY-MM-DD"},
            "text": {"type": "string", "description": "Part of the description."},
            "kind": _KIND,
            "only_without_category": {"type": "boolean"},
            "import_id": _STRING,
        },
    ),
    _read_tool(
        "get_budgets", "Monthly limits and how much is used.", {"month": _MONTH}
    ),
    _read_tool("get_profile", "Income, goals and preferences the user has given."),
    _read_tool("list_categories", "Existing category names."),
    _read_tool("list_imports", "Statements and invoices already brought in."),
    _read_tool(
        "get_savings",
        "Money the user keeps invested, by bank, with gains and goals, the "
        "emergency reserve (target, how much is missing, monthly plan, money not "
        "available at once, withdrawals by category) and statement lines of "
        "money saved or taken back that are not tied to a place yet.",
    ),
    _write_tool(
        "propose_transactions",
        "Suggests recording movements that are not in a statement yet: spending "
        "the user told you about, or what they plan for a coming date.",
        {
            "items": {
                "type": "array",
                "items": _object(
                    {
                        "date": {"type": "string", "description": "YYYY-MM-DD"},
                        "amount": _AMOUNT,
                        "kind": {
                            "type": "string",
                            "enum": ["EXPENSE", "INCOME", "SET_ASIDE"],
                            "description": "EXPENSE: money they pay or spend, such "
                            "as bills, purchases and help at home. INCOME: only "
                            "money they receive. SET_ASIDE: money going to savings, "
                            "the reserve or another account of theirs.",
                        },
                        "description": {
                            "type": "string",
                            "description": "Short, in Portuguese.",
                        },
                        "category": _nullable(_STRING),
                        "is_another_one": {
                            "type": "boolean",
                            "description": "True only after the person said it is "
                            "not the one already recorded.",
                        },
                    }
                ),
            }
        },
    ),
    _write_tool(
        "propose_categories",
        "Suggests categories for existing movements. Send one group per "
        "category, all in a single call. A new category name is created on "
        "approval.",
        {
            "groups": {
                "type": "array",
                "items": _object(
                    {
                        "category": _STRING,
                        "transaction_ids": {"type": "array", "items": _STRING},
                    }
                ),
            }
        },
    ),
    _write_tool(
        "propose_budgets",
        "Suggests monthly spending limits. A null category is the limit for "
        "the whole month.",
        {
            "month": {"type": "string", "description": "YYYY-MM"},
            "budgets": {
                "type": "array",
                "items": _object(
                    {"category": _nullable(_STRING), "limit_amount": _AMOUNT}
                ),
            },
        },
    ),
    _write_tool(
        "propose_profile_update",
        "Suggests saving what the user said about themselves. Null leaves a "
        "field as it is.",
        {
            "monthly_income": _nullable(_AMOUNT),
            "goals": _nullable(
                {
                    "type": "array",
                    "items": {"type": "string", "enum": list(FinancialGoal.values)},
                }
            ),
            "reminder_frequency": _nullable(
                {"type": "string", "enum": list(ReminderFrequency.values)}
            ),
            "city": _nullable(_STRING),
            "state": _nullable({"type": "string", "enum": list(BRAZIL_STATES)}),
            "nickname": _nullable(_STRING),
        },
    ),
    _write_tool(
        "propose_investment",
        "Suggests saving where the user keeps money and how much is there now. "
        "Sending an existing name and bank updates its balance.",
        {
            "name": {"type": "string", "description": "e.g. 'Viagem', 'Reserva'."},
            "bank": _STRING,
            "type": {"type": "string", "enum": list(InvestmentType.values)},
            "balance": {"type": "string", "description": "What is there now."},
            "is_reserve": _nullable({"type": "boolean"}),
            "access": {
                "type": "string",
                "enum": [*Access.values, "UNKNOWN"],
                "description": "How soon it can be taken out. UNKNOWN if not said.",
            },
        },
    ),
    _write_tool(
        "propose_investment_move",
        "Suggests recording money put into or taken out of one of those places. "
        "For money taken out, ask what it was used for and send it as category.",
        {
            "investment": {"type": "string", "description": "Its name."},
            "bank": _nullable(_STRING),
            "kind": {"type": "string", "enum": list(MoveKind.values)},
            "amount": _AMOUNT,
            "date": {"type": "string", "description": "YYYY-MM-DD"},
            "category": _nullable(_STRING),
        },
    ),
    _write_tool(
        "propose_reserve_goal",
        "Suggests the size of the emergency reserve: months of spending, or a "
        "value. Send one and null for the other.",
        {
            "months": _nullable({"type": "integer"}),
            "amount": _nullable(_AMOUNT),
        },
    ),
]
