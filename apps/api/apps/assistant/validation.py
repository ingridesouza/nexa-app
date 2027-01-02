"""Checks every value the model sends before it is used."""

import uuid
from datetime import date, datetime
from decimal import Decimal, InvalidOperation

from django.utils import timezone

from apps.finance.outlook import next_month
from apps.finance.services import month_bounds

from .errors import ToolError

MAX_AMOUNT = Decimal("999999999.99")


def amount(value) -> Decimal:
    try:
        number = Decimal(str(value).strip())
    except InvalidOperation as exc:
        raise ToolError(f"Invalid amount: {value!r}. Use e.g. '35.90'.") from exc
    if not number.is_finite() or number <= 0 or number > MAX_AMOUNT:
        raise ToolError("Amounts must be positive and realistic.")
    return number.quantize(Decimal("0.01"))


def day(value) -> date:
    try:
        parsed = date.fromisoformat(str(value))
    except ValueError as exc:
        raise ToolError(f"Invalid date: {value!r}. Use YYYY-MM-DD.") from exc
    # The whole next month can be planned, even from the first days of this one.
    _, latest = month_bounds(next_month(timezone.localdate()))
    if not date(1990, 1, 1) <= parsed <= latest:
        raise ToolError(f"Date out of range: {value}.")
    return parsed


def month(value) -> date:
    try:
        return datetime.strptime(str(value), "%Y-%m").date()
    except ValueError as exc:
        raise ToolError(f"Invalid month: {value!r}. Use YYYY-MM.") from exc


def text(value, limit: int, required: bool = True) -> str:
    cleaned = " ".join(str(value or "").split())[:limit]
    if required and not cleaned:
        raise ToolError("A required text is empty.")
    return cleaned


def items(value, limit: int) -> list:
    if not isinstance(value, list) or not value:
        raise ToolError("The list is empty.")
    if len(value) > limit:
        raise ToolError(f"Too many items at once (max {limit}).")
    return value


def choice(value, allowed) -> str:
    if value not in allowed:
        raise ToolError(f"Invalid value {value!r}. Allowed: {', '.join(allowed)}.")
    return value


def identifier(value) -> str:
    try:
        return str(uuid.UUID(str(value)))
    except ValueError as exc:
        raise ToolError(f"Invalid id: {value!r}.") from exc
