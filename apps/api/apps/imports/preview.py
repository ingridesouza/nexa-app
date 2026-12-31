"""What was read from a file, kept aside until the user allows saving it.

Only the reading is kept, never the file, so allowing it does not read it again.
"""

from dataclasses import asdict
from datetime import date, time
from decimal import Decimal

from .readers.base import RawTransaction, ReadResult
from .readers.identify import StatementInfo


def pack(info: StatementInfo, result: ReadResult, file_hash: str) -> dict:
    header = asdict(info)
    header["period_start"] = _day(info.period_start)
    header["period_end"] = _day(info.period_end)
    return {
        "file_hash": file_hash,
        "info": header,
        "transactions": [
            {
                "occurred_at": t.occurred_at.isoformat(),
                "description": t.description,
                "amount": str(t.amount),
                "external_id": t.external_id,
                "occurred_time": t.occurred_time and t.occurred_time.isoformat(),
                "category": t.category,
            }
            for t in result.transactions
        ],
        "opening_balance": _money(result.opening_balance),
        "closing_balance": _money(result.closing_balance),
        "period_start": _day(result.period_start),
        "period_end": _day(result.period_end),
    }


def unpack(payload: dict) -> tuple[StatementInfo, ReadResult, str]:
    header = dict(payload["info"])
    header["period_start"] = _to_day(header["period_start"])
    header["period_end"] = _to_day(header["period_end"])
    result = ReadResult(
        transactions=[
            RawTransaction(
                occurred_at=date.fromisoformat(t["occurred_at"]),
                description=t["description"],
                amount=Decimal(t["amount"]),
                external_id=t["external_id"],
                # Cards already waiting were packed without these two.
                occurred_time=_to_time(t.get("occurred_time")),
                category=t.get("category", ""),
            )
            for t in payload["transactions"]
        ],
        opening_balance=_to_money(payload["opening_balance"]),
        closing_balance=_to_money(payload["closing_balance"]),
        period_start=_to_day(payload["period_start"]),
        period_end=_to_day(payload["period_end"]),
    )
    return StatementInfo(**header), result, payload["file_hash"]


def _to_time(value: str | None) -> time | None:
    return time.fromisoformat(value) if value else None


def _day(value: date | None) -> str | None:
    return value.isoformat() if value else None


def _to_day(value: str | None) -> date | None:
    return date.fromisoformat(value) if value else None


def _money(value: Decimal | None) -> str | None:
    return None if value is None else str(value)


def _to_money(value: str | None) -> Decimal | None:
    return None if value is None else Decimal(value)
