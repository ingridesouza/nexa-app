from datetime import date
from decimal import Decimal

import pytest

from apps.finance.models import (
    Account,
    AccountRole,
    AccountType,
    CategoryKind,
    Transaction,
    TransactionNature,
)
from apps.imports.models import (
    BalanceCheckpoint,
    Import,
    ImportSourceType,
    ImportStatus,
)
from apps.imports.readers.base import ReadResult
from apps.imports.services import DuplicateImport, _check_balance, create_import
from apps.users.models import User

CSV_SAMPLE = (
    b"date,description,amount\n"
    b"2026-01-05,Salario,1000.00\n"
    b"2026-01-06,Mercado,-150.50\n"
)


def _account(user, name="Conta"):
    return Account.objects.create(
        user=user,
        name=name,
        institution="Nubank",
        role=AccountRole.PF,
        type=AccountType.CHECKING,
    )


@pytest.mark.django_db
def test_create_import_creates_transactions():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    account = _account(user)

    import_batch = create_import(user, account, ImportSourceType.CSV, CSV_SAMPLE)

    assert import_batch.status == ImportStatus.DONE
    assert import_batch.new_count == 2
    assert import_batch.duplicate_count == 0

    salario = Transaction.objects.get(account=account, original_description="Salario")
    assert salario.kind == CategoryKind.INCOME
    assert salario.amount == Decimal("1000.00")

    mercado = Transaction.objects.get(account=account, original_description="Mercado")
    assert mercado.kind == CategoryKind.EXPENSE
    assert mercado.amount == Decimal("150.50")


@pytest.mark.django_db
def test_reimporting_same_file_raises_duplicate():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    account = _account(user)
    create_import(user, account, ImportSourceType.CSV, CSV_SAMPLE)

    with pytest.raises(DuplicateImport):
        create_import(user, account, ImportSourceType.CSV, CSV_SAMPLE)


@pytest.mark.django_db
def test_overlapping_transactions_across_files_are_deduped():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    account = _account(user)
    create_import(user, account, ImportSourceType.CSV, CSV_SAMPLE)

    extra_sample = CSV_SAMPLE + b"2026-01-07,Internet,-99.90\n"
    import_batch = create_import(user, account, ImportSourceType.CSV, extra_sample)

    assert import_batch.new_count == 1
    assert import_batch.duplicate_count == 2
    assert Transaction.objects.filter(account=account).count() == 3


@pytest.mark.django_db
def test_transfer_between_own_accounts_is_detected():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    checking = _account(user, "Conta corrente")
    reserve = _account(user, "Reserva")

    create_import(
        user,
        checking,
        ImportSourceType.CSV,
        b"date,description,amount\n2026-01-10,Transferencia para reserva,-500.00\n",
    )
    create_import(
        user,
        reserve,
        ImportSourceType.CSV,
        b"date,description,amount\n2026-01-11,Transferencia recebida,500.00\n",
    )

    checking_txn = Transaction.objects.get(account=checking)
    reserve_txn = Transaction.objects.get(account=reserve)
    assert checking_txn.nature == TransactionNature.TRANSFER
    assert reserve_txn.nature == TransactionNature.TRANSFER
    assert checking_txn.transfer_pair_id == reserve_txn.id
    assert reserve_txn.transfer_pair_id == checking_txn.id


@pytest.mark.django_db
def test_unrelated_transactions_are_not_marked_as_transfer():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    checking = _account(user, "Conta corrente")
    reserve = _account(user, "Reserva")

    create_import(
        user,
        checking,
        ImportSourceType.CSV,
        b"date,description,amount\n2026-01-10,Mercado,-500.00\n",
    )
    create_import(
        user,
        reserve,
        ImportSourceType.CSV,
        b"date,description,amount\n2026-02-20,Salario,500.00\n",
    )

    checking_txn = Transaction.objects.get(account=checking)
    reserve_txn = Transaction.objects.get(account=reserve)
    assert checking_txn.nature == TransactionNature.NORMAL
    assert reserve_txn.nature == TransactionNature.NORMAL


@pytest.mark.django_db
def test_balance_mismatch_flags_import_for_review():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    account = _account(user)
    import_batch = Import.objects.create(
        user=user,
        account=account,
        source_type=ImportSourceType.CSV,
        file_hash="x" * 64,
    )
    result = ReadResult(
        transactions=[],
        opening_balance=Decimal("1000.00"),
        closing_balance=Decimal("1500.00"),
        period_end=date(2026, 1, 31),
    )

    needs_review = _check_balance(import_batch, result, new_transactions=[])

    assert needs_review is True
    checkpoint = BalanceCheckpoint.objects.get(import_batch=import_batch)
    assert checkpoint.difference == Decimal("-500.00")


@pytest.mark.django_db
def test_balance_match_does_not_flag_for_review():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    account = _account(user)
    import_batch = Import.objects.create(
        user=user,
        account=account,
        source_type=ImportSourceType.CSV,
        file_hash="y" * 64,
    )
    result = ReadResult(
        transactions=[],
        opening_balance=Decimal("1000.00"),
        closing_balance=Decimal("1000.00"),
        period_end=date(2026, 1, 31),
    )

    needs_review = _check_balance(import_batch, result, new_transactions=[])

    assert needs_review is False


@pytest.mark.django_db
def test_invalid_csv_marks_import_as_failed():
    user = User.objects.create_user(email="user@nexa.com", password="12345678")
    account = _account(user)

    import_batch = create_import(
        user, account, ImportSourceType.CSV, b"not,a,valid,csv\n"
    )

    assert import_batch.status == ImportStatus.FAILED
    assert import_batch.error_code == "READER_ERROR"
    assert import_batch.error_message
