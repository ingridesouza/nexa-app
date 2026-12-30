import hashlib
import re
from collections import Counter
from datetime import datetime, time, timedelta
from decimal import Decimal

from django.db import transaction as db_transaction
from django.utils import timezone

from apps.core import ai
from apps.finance.categorize import Categorizer
from apps.finance.models import (
    Account,
    AccountType,
    CategoryKind,
    Transaction,
    TransactionNature,
)

from .models import BalanceCheckpoint, Import, ImportStatus
from .readers.base import ReaderError
from .readers.identify import StatementInfo, holder_matches
from .readers.statement import READER_BY_SOURCE_TYPE, read_statement

# Transfers between a user's own accounts post on the receiving side up
# to a couple of business days after the sending side.
TRANSFER_MATCH_WINDOW = timedelta(days=3)

# Below this, a reconciliation gap is rounding noise, not a real problem.
BALANCE_TOLERANCE = Decimal("0.01")

_WHITESPACE_RE = re.compile(r"\s+")


class DuplicateImport(Exception):
    """Raised when the same file was already imported for this account."""


def compute_file_hash(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def _normalize_description(description: str) -> str:
    return _WHITESPACE_RE.sub(" ", description).strip().lower()


def _dedup_hash(
    account_id, external_id: str, occurred_at, amount: Decimal, description: str
) -> str:
    key = f"{account_id}|{external_id}|{occurred_at.isoformat()}|{amount}|{_normalize_description(description)}"
    return hashlib.sha256(key.encode("utf-8")).hexdigest()


def _find_or_create_account(user, info: StatementInfo) -> Account:
    account, _ = Account.objects.get_or_create(
        user=user,
        institution=info.bank_name,
        type=info.account_type,
        external_ref=info.account_suffix,
        defaults={
            "name": (
                f"{info.bank_name} final {info.account_suffix}"
                if info.account_suffix
                else info.bank_name
            ),
            "role": info.role,
        },
    )
    return account


def _already_imported(user, file_hash: str) -> bool:
    return (
        Import.objects.filter(user=user, file_hash=file_hash)
        .exclude(status=ImportStatus.FAILED)
        .exists()
    )


def read_new_statement(user, raw: bytes, filename: str):
    """Reads a file the user only attached, saving nothing: type, bank and
    account come from the file itself. Raises ReaderError when it cannot.
    """
    file_hash = compute_file_hash(raw)
    # Checked first: reading may cost an AI call.
    if _already_imported(user, file_hash):
        raise DuplicateImport
    info, result = read_statement(raw, filename, ai.allowed_provider(user))
    return info, result, file_hash


def save_statement(user, info: StatementInfo, result, file_hash: str) -> Import:
    with db_transaction.atomic():
        if _already_imported(user, file_hash):
            raise DuplicateImport
        account = _find_or_create_account(user, info)
        import_batch = Import.objects.create(
            user=user,
            account=account,
            source_type=info.source_type,
            file_hash=file_hash,
            status=ImportStatus.PROCESSING,
            bank_name=info.bank_name[:60],
            holder_name=info.holder_name[:120],
            holder_document=info.holder_document,
            agency=info.agency,
            account_suffix=info.account_suffix,
            holder_matches_user=holder_matches(user.full_name, info.holder_name),
        )
        _save_result(import_batch, result)
        # The period printed on the statement beats the first/last movement.
        if info.period_start and info.period_end:
            import_batch.period_start = info.period_start
            import_batch.period_end = info.period_end
            import_batch.save(update_fields=["period_start", "period_end"])
    return import_batch


def import_statement(user, raw: bytes, filename: str) -> Import:
    return save_statement(user, *read_new_statement(user, raw, filename))


def preview_movements(user, info: StatementInfo, result) -> list[dict]:
    """What saving would bring, without creating anything."""
    account = Account.objects.filter(
        user=user,
        institution=info.bank_name,
        type=info.account_type,
        external_ref=info.account_suffix,
    ).first()
    categorizer = Categorizer(user)
    movements = []
    for raw_txn, dedup_hash in _with_hashes(
        account and account.id, result.transactions
    ):
        kind = CategoryKind.INCOME if raw_txn.amount >= 0 else CategoryKind.EXPENSE
        category = categorizer.guess(raw_txn.description, kind)
        movements.append(
            {
                "date": raw_txn.occurred_at,
                "description": raw_txn.description,
                "amount": raw_txn.amount,
                "category": category.name if category else None,
                "known": bool(account)
                and Transaction.objects.filter(
                    account=account, dedup_hash=dedup_hash
                ).exists(),
            }
        )
    return movements


def _with_hashes(account_id, raw_transactions):
    """Pairs each line with the key that recognizes it in a later file.

    Two identical purchases on one day are two movements, so each repeat gets
    its own key. A bank's own identifier already tells them apart.
    """
    seen: Counter = Counter()
    for raw_txn in raw_transactions:
        key = _dedup_hash(
            account_id,
            raw_txn.external_id,
            raw_txn.occurred_at,
            raw_txn.amount,
            raw_txn.description,
        )
        seen[key] += 1
        if seen[key] > 1 and not raw_txn.external_id:
            key = hashlib.sha256(f"{key}|{seen[key]}".encode()).hexdigest()
        yield raw_txn, key


def create_import(user, account: Account, source_type: str, raw: bytes) -> Import:
    """Creates and synchronously processes an import.

    There is no task queue yet (Celery is in the spec but not wired up),
    and a single statement is small enough that processing it inline, in
    the same request, is simpler and good enough for now.
    """
    file_hash = compute_file_hash(raw)
    already_imported = (
        Import.objects.filter(account=account, file_hash=file_hash)
        .exclude(status=ImportStatus.FAILED)
        .exists()
    )
    if already_imported:
        raise DuplicateImport

    import_batch = Import.objects.create(
        user=user,
        account=account,
        source_type=source_type,
        file_hash=file_hash,
        status=ImportStatus.PROCESSING,
    )
    _process_import(import_batch, raw)
    return import_batch


def _process_import(import_batch: Import, raw: bytes) -> None:
    reader_class = READER_BY_SOURCE_TYPE[import_batch.source_type]
    try:
        result = reader_class().read(raw)
    except ReaderError as exc:
        import_batch.status = ImportStatus.FAILED
        import_batch.error_code = "READER_ERROR"
        import_batch.error_message = str(exc)
        import_batch.save(
            update_fields=["status", "error_code", "error_message", "updated_at"]
        )
        return

    _save_result(import_batch, result)


def _save_result(import_batch: Import, result) -> None:
    with db_transaction.atomic():
        new_transactions = _save_transactions(import_batch, result.transactions)
        _detect_transfers(import_batch.account.user, new_transactions)
        _mark_card_payments(import_batch.account, new_transactions)
        needs_review = _check_balance(import_batch, result, new_transactions)

        import_batch.status = ImportStatus.DONE
        import_batch.period_start = result.period_start
        import_batch.period_end = result.period_end
        import_batch.new_count = len(new_transactions)
        import_batch.duplicate_count = len(result.transactions) - len(new_transactions)
        import_batch.transfer_count = sum(
            1 for t in new_transactions if t.nature == TransactionNature.TRANSFER
        )
        import_batch.needs_review = needs_review
        import_batch.review_count = 1 if needs_review else 0
        import_batch.save()


def _save_transactions(import_batch: Import, raw_transactions) -> list[Transaction]:
    account = import_batch.account
    categorizer = Categorizer(account.user)
    created: list[Transaction] = []
    for raw_txn, dedup_hash in _with_hashes(account.id, raw_transactions):
        if Transaction.objects.filter(account=account, dedup_hash=dedup_hash).exists():
            continue

        kind = CategoryKind.INCOME if raw_txn.amount >= 0 else CategoryKind.EXPENSE
        created.append(
            Transaction.objects.create(
                user=account.user,
                account=account,
                import_batch=import_batch,
                kind=kind,
                category=categorizer.guess(raw_txn.description, kind),
                amount=abs(raw_txn.amount),
                occurred_at=timezone.make_aware(
                    datetime.combine(raw_txn.occurred_at, time.min)
                ),
                original_description=raw_txn.description,
                note=raw_txn.description,
                external_id=raw_txn.external_id,
                dedup_hash=dedup_hash,
            )
        )
    return created


def _mark_card_payments(account, new_transactions: list[Transaction]) -> None:
    """Paying a card bill shows on the card as money coming in; it is not income."""
    if account.type != AccountType.CREDIT_CARD:
        return
    for txn in new_transactions:
        if (
            txn.nature == TransactionNature.NORMAL
            and txn.kind == CategoryKind.INCOME
            and "pagamento" in txn.original_description.casefold()
        ):
            txn.nature = TransactionNature.BILL_PAYMENT
            txn.save(update_fields=["nature", "updated_at"])


def _signed_amount(transaction: Transaction) -> Decimal:
    return (
        transaction.amount
        if transaction.kind == CategoryKind.INCOME
        else -transaction.amount
    )


def _detect_transfers(user, new_transactions: list[Transaction]) -> None:
    """Pairs a new transaction with an opposite one in another of the
    user's accounts, within a short date window - the signature of
    moving money between your own accounts rather than real income or
    an expense.
    """
    for txn in new_transactions:
        if txn.nature != TransactionNature.NORMAL:
            continue

        window_start = txn.occurred_at - TRANSFER_MATCH_WINDOW
        window_end = txn.occurred_at + TRANSFER_MATCH_WINDOW
        candidate = (
            Transaction.objects.filter(
                user=user,
                nature=TransactionNature.NORMAL,
                transfer_pair__isnull=True,
                amount=txn.amount,
                occurred_at__gte=window_start,
                occurred_at__lte=window_end,
            )
            .exclude(account=txn.account)
            .exclude(id=txn.id)
            .exclude(kind=txn.kind)
            .order_by("occurred_at")
            .first()
        )
        if candidate is None:
            continue

        Transaction.objects.filter(id__in=[txn.id, candidate.id]).update(
            nature=TransactionNature.TRANSFER
        )
        txn.transfer_pair_id = candidate.id
        candidate.transfer_pair_id = txn.id
        txn.nature = TransactionNature.TRANSFER
        candidate.nature = TransactionNature.TRANSFER
        txn.save(update_fields=["transfer_pair"])
        candidate.save(update_fields=["transfer_pair"])


def _check_balance(
    import_batch: Import, result, new_transactions: list[Transaction]
) -> bool:
    if result.opening_balance is None or result.closing_balance is None:
        return False

    moved = sum((_signed_amount(t) for t in new_transactions), Decimal("0.00"))
    computed_balance = result.opening_balance + moved
    difference = computed_balance - result.closing_balance

    BalanceCheckpoint.objects.create(
        account=import_batch.account,
        import_batch=import_batch,
        checkpoint_date=result.period_end or import_batch.created_at.date(),
        statement_balance=result.closing_balance,
        computed_balance=computed_balance,
        difference=difference,
    )
    return abs(difference) > BALANCE_TOLERANCE
