import io
from decimal import Decimal

from ofxparse import OfxParser

from .base import RawTransaction, ReaderError, ReadResult, check_file_size


class OFXReader:
    """Reads OFX 1.x/2.x bank statements via the ofxparse library."""

    def read(self, raw: bytes) -> ReadResult:
        check_file_size(raw)
        try:
            ofx = OfxParser.parse(io.BytesIO(raw))
        except Exception as exc:  # noqa: BLE001 - ofxparse raises varied errors
            raise ReaderError(f"Nao foi possivel ler o arquivo OFX: {exc}") from exc

        account = ofx.account
        if account is None or account.statement is None:
            raise ReaderError("OFX sem conta ou extrato.")

        statement = account.statement
        transactions = [
            RawTransaction(
                occurred_at=txn.date.date(),
                description=(txn.memo or txn.payee or "").strip(),
                amount=Decimal(str(txn.amount)),
                external_id=txn.id or "",
            )
            for txn in statement.transactions
        ]

        # OFX only carries a ledger (closing) balance as of DTASOF; there is
        # no opening balance field, so reconciliation falls back to summing
        # transactions against the closing balance alone.
        return ReadResult(
            transactions=transactions,
            closing_balance=(
                Decimal(str(statement.balance))
                if statement.balance is not None
                else None
            ),
            period_start=statement.start_date.date() if statement.start_date else None,
            period_end=statement.end_date.date() if statement.end_date else None,
        )
