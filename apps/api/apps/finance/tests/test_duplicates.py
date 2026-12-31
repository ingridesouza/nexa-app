from datetime import date, datetime, time
from decimal import Decimal

import pytest
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.assistant import proposals
from apps.assistant.errors import ToolError
from apps.finance.categorize import Categorizer
from apps.finance.models import Category, CategoryKind, Transaction
from apps.finance.services import find_repeat
from apps.imports import services
from apps.imports.models import ImportSourceType
from apps.imports.readers.base import RawTransaction, ReadResult
from apps.imports.readers.identify import StatementInfo
from apps.users.models import User

pytestmark = pytest.mark.django_db

DAY = date(2026, 3, 10)


@pytest.fixture
def user():
    return User.objects.create_user(email="dup@nexa.com", password="12345678")


def bring(user, lines, bank="Banco Sol", suffix="1111", file_hash="a"):
    info = StatementInfo(
        source_type=ImportSourceType.AI_DOCUMENT,
        bank_name=bank,
        account_suffix=suffix,
    )
    result = ReadResult(
        transactions=lines, period_start=DAY, period_end=date(2026, 3, 31)
    )
    return services.save_statement(user, info, result, file_hash * 64)


def line(description, amount="-35.00", day=DAY, **extra):
    return RawTransaction(
        occurred_at=day, description=description, amount=Decimal(amount), **extra
    )


def typed(user, note, amount="35.00", day=DAY):
    return Transaction.objects.create(
        user=user,
        kind=CategoryKind.EXPENSE,
        amount=Decimal(amount),
        note=note,
        occurred_at=timezone.make_aware(datetime.combine(day, time(12))),
    )


def test_what_was_typed_is_not_repeated_by_the_statement(user):
    mine = typed(user, "Padaria")

    batch = bring(user, [line("Compra no débito PANIFICADORA PAO BOM")])

    assert (batch.new_count, batch.duplicate_count) == (0, 1)
    assert Transaction.objects.count() == 1
    mine.refresh_from_db()
    # Still the person's words, now tied to the bank's line.
    assert mine.note == "Padaria"
    assert mine.account.institution == "Banco Sol"
    assert mine.original_description.startswith("Compra no débito")


def test_one_typed_movement_stands_for_only_one_line(user):
    typed(user, "Café")

    batch = bring(user, [line("Compra no débito Café"), line("Compra no débito Café")])

    assert (batch.new_count, batch.duplicate_count) == (1, 1)


def test_same_file_as_photo_and_pdf_is_not_counted_twice(user):
    pix = "Transferência enviada pelo Pix - MARIA DA SILVA - •••.111.222-•• - BANCO"
    bring(user, [line(pix)])

    again = bring(user, [line("Pix enviado Maria Silva")], suffix="", file_hash="b")

    assert (again.new_count, again.duplicate_count) == (0, 1)


def test_different_person_bank_or_time_is_another_movement(user):
    bring(user, [line("Pix enviado Maria", occurred_time=time(9, 0))])

    other_person = bring(user, [line("Pix enviado Joana")], file_hash="b")
    other_bank = bring(
        user, [line("Pix enviado Maria")], bank="Banco Lua", file_hash="c"
    )
    other_time = bring(
        user,
        [line("Pix enviado Maria Souza", occurred_time=time(18, 0))],
        file_hash="d",
    )
    other_day = bring(
        user, [line("Pix enviado Maria", day=date(2026, 3, 11))], file_hash="e"
    )

    assert [b.new_count for b in (other_person, other_bank, other_time, other_day)] == [
        1,
        1,
        1,
        1,
    ]


def test_preview_tells_which_were_already_written_down(user):
    typed(user, "Padaria")

    movements = services.preview_movements(
        user,
        StatementInfo(source_type=ImportSourceType.AI_DOCUMENT, bank_name="Sol"),
        ReadResult(transactions=[line("Débito Pão Bom"), line("Feira", "-9.00")]),
    )

    assert [(m["known"], m["typed"]) for m in movements] == [
        (True, "Padaria"),
        (False, None),
    ]
    assert Transaction.objects.count() == 1


def test_suggested_category_counts_only_if_it_exists(user):
    Category.objects.create(user=user, name="Mimos", kind=CategoryKind.EXPENSE)
    categorizer = Categorizer(user)

    assert categorizer.guess("Loja Sol", "EXPENSE", "mimos").name == "Mimos"
    assert categorizer.guess("Loja Sol", "EXPENSE", "Inventada") is None
    assert categorizer.guess("Loja Sol", "INCOME", "Mimos") is None


def test_registering_the_same_expense_again_asks_first(user):
    bring(user, [line("Compra no débito Drogaria Sol")])
    client = APIClient()
    client.force_authenticate(user)
    body = {
        "kind": "EXPENSE",
        "amount": "35.00",
        "note": "farmácia",
        "occurred_at": "2026-03-10T12:00:00-03:00",
    }

    asked = client.post(reverse("transactions"), body, format="json")
    confirmed = client.post(
        reverse("transactions"), {**body, "confirm_duplicate": True}, format="json"
    )

    assert asked.status_code == 409
    assert "R$ 35,00 em 10/03" in asked.json()["detail"]
    assert confirmed.status_code == 201
    assert Transaction.objects.count() == 2


def test_two_different_things_typed_on_one_day_are_both_kept(user):
    typed(user, "Café", "10.00")

    assert (
        find_repeat(
            user,
            {
                "kind": "EXPENSE",
                "amount": Decimal("10.00"),
                "note": "Estacionamento",
                "occurred_at": timezone.make_aware(datetime.combine(DAY, time(15))),
            },
        )
        is None
    )


def test_nilo_does_not_record_what_is_already_there(user):
    typed(user, "Padaria")
    item = {
        "date": "2026-03-10",
        "amount": "35.00",
        "kind": "EXPENSE",
        "description": "Padaria",
        "category": None,
    }

    with pytest.raises(ToolError):
        proposals.draft(user, "propose_transactions", {"items": [item]})

    other = proposals.draft(
        user, "propose_transactions", {"items": [{**item, "is_another_one": True}]}
    )
    proposals.apply(user, other.kind, other.payload)
    assert Transaction.objects.count() == 2
