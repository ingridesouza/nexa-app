from dataclasses import dataclass, field
from datetime import date, time
from decimal import Decimal

# A real bank statement/invoice is at most a few hundred KB; 10 MB is
# generous headroom while still bounding the memory and CPU a single
# upload can consume (a "PDF bomb" - huge page count or giant embedded
# content - would otherwise tie up a worker for minutes).
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024
MAX_PDF_PAGES = 50


@dataclass
class RawTransaction:
    """One statement line, before dedup/transfer/categorization.

    amount is signed: positive is money in, negative is money out.
    """

    occurred_at: date
    description: str
    amount: Decimal
    external_id: str = ""
    # Only when the file prints it.
    occurred_time: time | None = None
    # A category suggested by the reading; checked against the person's own.
    category: str = ""


@dataclass
class ReadResult:
    transactions: list[RawTransaction] = field(default_factory=list)
    opening_balance: Decimal | None = None
    closing_balance: Decimal | None = None
    period_start: date | None = None
    period_end: date | None = None


class ReaderError(Exception):
    """Raised when a reader cannot make sense of the given content."""


class ReceiptFound(ReaderError):
    """A single payment receipt: something to record, not a statement."""

    def __init__(self, transactions: list[RawTransaction]):
        super().__init__(
            "Esse arquivo é um comprovante. Envie pela conversa com o Nilo "
            "para registrar."
        )
        self.transactions = transactions


def check_file_size(raw: bytes) -> None:
    """Rejects an upload before any parsing work is spent on it."""
    if len(raw) > MAX_FILE_SIZE_BYTES:
        raise ReaderError(
            f"Arquivo maior que o limite de {MAX_FILE_SIZE_BYTES // (1024 * 1024)} MB."
        )


class Reader:
    """Interface every statement/invoice reader implements.

    A reader turns raw file bytes into a ReadResult. It never touches the
    database or the request/user - that is the import service's job.
    """

    def read(self, raw: bytes) -> ReadResult:
        raise NotImplementedError
