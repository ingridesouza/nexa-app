"""What Nilo can read and suggest about money put aside.

Same rule as the rest: reading runs at once, writing only draws a card, and the
ownership is checked again when the person taps to allow it.
"""

from decimal import Decimal

from django.utils import timezone

from apps.finance.models import CategoryKind
from apps.wealth import services
from apps.wealth.models import Access, Investment, InvestmentType, MoveKind
from apps.wealth.overview import get_overview

from . import validation
from .categories import find_category, get_or_create_category
from .errors import ToolError
from .formatting import br_date, brl
from .models import ActionKind


def read(user, data: dict) -> dict:
    overview = get_overview(user)
    return {
        key: overview[key]
        for key in (
            "total",
            "investments",
            "earned_12m",
            "by_bank",
            "reserve",
            "pending_count",
            "pending_lines",
        )
    }


def _matching(user, name: str, bank: str | None) -> list[Investment]:
    return [
        item
        for item in Investment.objects.filter(user=user)
        if services.bank_key(item.name) == services.bank_key(name)
        and (not bank or services.bank_key(item.institution) == services.bank_key(bank))
    ]


def _balance(value) -> Decimal:
    """Unlike a movement, what is kept somewhere may be zero."""
    if str(value).strip() in ("0", "0.0", "0.00"):
        return Decimal("0.00")
    return validation.amount(value)


def draft_investment(user, data: dict) -> tuple[str, dict, str, list[str]]:
    name = validation.text(data.get("name"), 60)
    bank = validation.text(data.get("bank"), 60)
    kind = validation.choice(data.get("type"), InvestmentType.values)
    balance = _balance(data.get("balance"))
    reserve = data.get("is_reserve")
    access = validation.choice(data.get("access"), [*Access.values, "UNKNOWN"])
    found = _matching(user, name, bank)
    payload = {
        "id": str(found[0].id) if found else None,
        "name": name,
        "institution": bank,
        "type": kind,
        "balance": str(balance),
        "is_reserve": None if reserve is None else bool(reserve),
        "access": "" if access == "UNKNOWN" else access,
    }
    lines = [
        f"{InvestmentType(kind).label} “{name}” no {bank}",
        f"Guardado hoje: {brl(balance)}",
    ]
    if reserve:
        lines.append("Conta como reserva de emergência")
    if payload["access"]:
        lines.append(f"Disponível: {Access(payload['access']).label.lower()}")
    title = (
        "Atualizar o que está guardado" if found else "Cadastrar o que está guardado"
    )
    return ActionKind.SAVE_INVESTMENT, payload, title, lines


def draft_move(user, data: dict) -> tuple[str, dict, str, list[str]]:
    name = validation.text(data.get("investment"), 60)
    bank = validation.text(data.get("bank"), 60, required=False)
    found = _matching(user, name, bank)
    if not found:
        raise ToolError(
            f"There is nothing called {name!r}. Read get_savings, and if it is new "
            "propose it first with propose_investment."
        )
    if len(found) > 1:
        raise ToolError("More than one has that name: send the bank too.")
    investment = found[0]
    kind = validation.choice(data.get("kind"), MoveKind.values)
    amount = validation.amount(data.get("amount"))
    day = validation.day(data.get("date"))
    if day > timezone.localdate():
        raise ToolError(
            "The date cannot be in the future. The money has not moved, so do not "
            "record it with another date. For a plan, use propose_transactions "
            "with SET_ASIDE and the real date, and record the deposit when the "
            "person says it was sent."
        )
    if kind == MoveKind.WITHDRAWAL and amount > investment.balance:
        raise ToolError(
            f"Only {investment.balance} is kept there. Ask whether the balance is "
            "right before going on."
        )
    category = ""
    if kind == MoveKind.WITHDRAWAL and data.get("category"):
        category = validation.text(data["category"], 60)
        exists = find_category(user, category, CategoryKind.EXPENSE)
        category = exists.name if exists else category

    verb = "Resgate de" if kind == MoveKind.WITHDRAWAL else "Guardar"
    lines = [
        f"{br_date(day)} · {verb} {brl(amount)}",
        f"{investment.name} no {investment.institution}",
    ]
    if category:
        lines.append(f"Usado em: {category}")
    payload = {
        "investment": str(investment.id),
        "kind": kind,
        "amount": str(amount),
        "date": day.isoformat(),
        "category": category,
    }
    title = (
        "Registrar resgate"
        if kind == MoveKind.WITHDRAWAL
        else "Registrar valor guardado"
    )
    return ActionKind.INVESTMENT_MOVE, payload, title, lines


def draft_goal(user, data: dict) -> tuple[str, dict, str, list[str]]:
    months, amount = data.get("months"), data.get("amount")
    if (months is None) == (amount is None):
        raise ToolError("Send months or amount, one of the two.")
    if amount is not None:
        value = validation.amount(amount)
        payload = {"amount": str(value)}
        lines = [f"Meta: {brl(value)}"]
    else:
        if not isinstance(months, int) or not 1 <= months <= 36:
            raise ToolError("Months must be between 1 and 36.")
        payload = {"months": months}
        lines = [f"Meta: {months} meses de gastos"]
    return (
        ActionKind.SET_RESERVE_GOAL,
        payload,
        "Definir a meta da reserva",
        lines,
    )


def apply_investment(user, payload: dict) -> None:
    changes = {
        "name": payload["name"],
        "institution": payload["institution"],
        "type": payload["type"],
        "balance": Decimal(payload["balance"]),
    }
    if payload["is_reserve"] is not None:
        changes["is_reserve"] = payload["is_reserve"]
    if payload.get("access"):
        changes["access"] = payload["access"]
    if payload["id"]:
        investment = Investment.objects.get(id=payload["id"], user=user)
        services.update_investment(investment, changes)
    else:
        services.create_investment(user, changes)


def apply_move(user, payload: dict) -> None:
    investment = Investment.objects.get(id=payload["investment"], user=user)
    category = (
        get_or_create_category(user, payload["category"], CategoryKind.EXPENSE)
        if payload["category"]
        else None
    )
    services.register_move(
        user,
        investment,
        payload["kind"],
        Decimal(payload["amount"]),
        validation.day(payload["date"]),
        category,
    )


def apply_goal(user, payload: dict) -> None:
    amount = payload.get("amount")
    services.set_reserve_goal(
        user, payload.get("months"), Decimal(amount) if amount else None
    )
