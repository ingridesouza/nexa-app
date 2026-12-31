"""Tells whether a movement being brought in is one the person already has.

Compared: income or expense, amount, date, time, institution and who paid or
received. One existing movement can stand for only one incoming line, so two
real coffees on the same day stay two.
"""

from calendar import monthrange
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from decimal import Decimal

from django.utils import timezone

from .models import Transaction
from .text import describe, fold, place_key

# A purchase written down by hand may be dated a day off the bank's.
TYPED_DAY_SLACK = timedelta(days=1)
TIME_TOLERANCE_MINUTES = 5


@dataclass(frozen=True)
class Incoming:
    kind: str
    amount: Decimal  # always positive
    day: date
    description: str
    # False for something the person or Nilo wrote down, with no bank line.
    from_bank: bool = True
    at: time | None = None
    institution: str = ""
    account_type: str = ""
    account_suffix: str = ""
    external_id: str = ""


class Matcher:
    """Loads what could collide once, before anything new is saved."""

    def __init__(self, user, incoming: list[Incoming]):
        self.rows = []
        self.used: set = set()
        if incoming:
            days = [item.day for item in incoming]
            # Whole months, where something planned ahead may be waiting.
            first, last = min(days), max(days)
            month_end = last.replace(day=monthrange(last.year, last.month)[1])
            start = datetime.combine(
                min(first - TYPED_DAY_SLACK, first.replace(day=1)), time.min
            )
            end = datetime.combine(max(last + TYPED_DAY_SLACK, month_end), time.max)
            self.rows = list(
                Transaction.objects.filter(
                    user=user,
                    amount__in={item.amount for item in incoming},
                    occurred_at__gte=timezone.make_aware(start),
                    occurred_at__lte=timezone.make_aware(end),
                )
                .select_related("account")
                .order_by("occurred_at", "created_at")
            )

    def claim(self, row) -> None:
        self.used.add(row.id)

    def match(self, item: Incoming) -> Transaction | None:
        """The existing movement this one repeats, if any; it is then taken."""
        found = []
        for row in self.rows:
            if row.id in self.used:
                continue
            rank = _rank(row, item)
            if rank is not None:
                found.append((rank, len(found), row))
        if not found:
            return None
        row = min(found)[2]
        self.claim(row)
        return row


def already_recorded(user, items: list[Incoming]) -> list[Transaction | None]:
    """For things about to be written down by hand, one answer for each."""
    matcher = Matcher(user, items)
    return [matcher.match(item) for item in items]


def is_typed(row) -> bool:
    return not row.original_description


def is_planned(row) -> bool:
    """Written down before it happened, such as next month's rent."""
    if not is_typed(row) or row.created_at is None:
        return False
    written = timezone.localtime(row.created_at).date()
    return timezone.localtime(row.occurred_at).date() > written


def _rank(row: Transaction, item: Incoming) -> tuple | None:
    """None when they are different movements; lower ranks are closer."""
    if row.kind != item.kind or row.amount != item.amount:
        return None
    local = timezone.localtime(row.occurred_at)
    apart = abs((local.date() - item.day).days)
    typed = is_typed(row) or not item.from_bank
    # A plan is for the month: the real line may come on any day of it.
    day = local.date()
    if is_planned(row) and (day.year, day.month) == (item.day.year, item.day.month):
        return (apart, True) if _same_place_kept(row, item) else None
    if apart > (TYPED_DAY_SLACK.days if typed else 0):
        return None
    if not typed and not _times_agree(local.time(), item.at):
        return None
    if not _same_place_kept(row, item):
        return None

    title, channel = describe(row.original_description or row.note)
    other_title, other_channel = describe(item.description)
    same_name = _names_agree(title, other_title)
    bank_and_typed = is_typed(row) == item.from_bank
    if bank_and_typed:
        # A bank never words it as the person did ("padaria"), so the same
        # amount on the same day is enough.
        if not same_name and apart:
            return None
    else:
        if not same_name:
            return None
        if channel and other_channel and channel != other_channel:
            return None
    return (apart, not same_name)


def _times_agree(existing: time, incoming: time | None) -> bool:
    """Midnight means the statement printed no time."""
    if incoming is None or existing == time.min:
        return True
    minutes = abs(
        (existing.hour * 60 + existing.minute) - (incoming.hour * 60 + incoming.minute)
    )
    return minutes <= TIME_TOLERANCE_MINUTES


def _same_place_kept(row: Transaction, item: Incoming) -> bool:
    """Same institution and account, when both sides say which."""
    account = row.account
    if not account or not item.institution:
        return True
    if not _names_agree(account.institution, item.institution):
        return False
    if item.account_type and account.type != item.account_type:
        return False
    if (
        account.external_ref
        and item.account_suffix
        and account.external_ref != item.account_suffix
    ):
        return False
    return not (
        item.external_id
        and row.external_id
        and account.external_ref == item.account_suffix
        and row.external_id != item.external_id
    )


def _names_agree(first: str, second: str) -> bool:
    """Banks cut and reword names, so most shared words are enough."""
    a = set((place_key(first) or fold(first)).split())
    b = set((place_key(second) or fold(second)).split())
    if not a or not b:
        return True
    return len(a & b) / min(len(a), len(b)) >= 0.6
