"""Recognizes which statement was uploaded and who and where it belongs to.

Deterministic on purpose: each supported layout is matched by its own
markers. A future AI reader would plug in where UNSUPPORTED is raised.
"""

import io
import re
import unicodedata
from dataclasses import dataclass, replace
from datetime import date

from ofxparse import OfxParser

from apps.finance.models import AccountRole, AccountType

from ..models import ImportSourceType
from .base import ReaderError, check_file_size
from .csv_reader import REQUIRED_COLUMNS
from .text_utils import extract_pdf_text

ACCEPTED_DESCRIPTION = (
    "PDF de extrato ou fatura do Nubank, PDF de extrato do Itaú, "
    "ou arquivos OFX e CSV de qualquer banco"
)
UNSUPPORTED = f"Ainda não sei ler esse arquivo. Envie {ACCEPTED_DESCRIPTION}."

_CPF_MASKED_RE = re.compile(r"CPF\s+•{3}\.(\d{3})\.(\d{3})-•{2}")
_CPF_FULL_RE = re.compile(r"CPF:\s*\d{3}\.?(\d{3})\.?(\d{3})-?\d{2}")
_CNPJ_RE = re.compile(r"CNPJ\s+\d{2}\.\d{3}\.\d{3}/(\d{4})-(\d{2})")
_NUBANK_AGENCY_RE = re.compile(r"Ag[êe]ncia\s+(\d{3,5})")
_NUBANK_ACCOUNT_RE = re.compile(r"^(\d{5,}-\d)$", re.MULTILINE)
_ITAU_ACCOUNT_RE = re.compile(
    r"ag[êe]ncia:\s*(\d{3,5})\s+conta:\s*(\d+-\d)", re.IGNORECASE
)
_ITAU_PERIOD_RE = re.compile(
    r"Per[íi]odo de visualiza[çc][ãa]o:\s*(\d{2})/(\d{2})/(\d{4})\s+at[ée]\s+"
    r"(\d{2})/(\d{2})/(\d{4})"
)
_CARD_SUFFIX_RE = re.compile(r"•+ ?(\d{4})\b")
_GREETING_RE = re.compile(r"^Ol[áa],\s*([^.\n]+)\.", re.MULTILINE)
_LEADING_CNPJ_ROOT_RE = re.compile(r"^\d{2}\.\d{3}\.\d{3}\s+")
_NAME_PARTICLES = {"de", "da", "do", "das", "dos", "e"}


@dataclass(frozen=True)
class StatementInfo:
    source_type: str
    bank_name: str
    account_type: str = AccountType.CHECKING
    role: str = AccountRole.PF
    holder_name: str = ""
    holder_document: str = ""
    agency: str = ""
    account_suffix: str = ""
    period_start: date | None = None
    period_end: date | None = None


def _first_line(text: str) -> str:
    return next((line.strip() for line in text.splitlines() if line.strip()), "")


def _suffix(account_number: str) -> str:
    return re.sub(r"\D", "", account_number)[-4:]


def _masked_cpf(match: re.Match) -> str:
    return f"•••.{match.group(1)}.{match.group(2)}-••"


def _nubank_statement(text: str) -> StatementInfo:
    cnpj = _CNPJ_RE.search(text.split("Movimenta")[0])
    cpf = _CPF_MASKED_RE.search(text)
    agency = _NUBANK_AGENCY_RE.search(text)
    account = _NUBANK_ACCOUNT_RE.search(text)
    document = ""
    if cpf:
        document = _masked_cpf(cpf)
    elif cnpj:
        document = f"••.•••.•••/{cnpj.group(1)}-{cnpj.group(2)}"
    return StatementInfo(
        source_type=ImportSourceType.PDF_NUBANK_EXTRATO,
        bank_name="Nubank",
        role=AccountRole.PJ if cnpj and not cpf else AccountRole.PF,
        holder_name=_LEADING_CNPJ_ROOT_RE.sub("", _first_line(text)),
        holder_document=document,
        agency=agency.group(1) if agency else "",
        account_suffix=_suffix(account.group(1)) if account else "",
    )


def _nubank_invoice(text: str) -> StatementInfo:
    greeting = _GREETING_RE.search(text)
    card = _CARD_SUFFIX_RE.search(text)
    return StatementInfo(
        source_type=ImportSourceType.PDF_NUBANK_FATURA,
        bank_name="Nubank",
        account_type=AccountType.CREDIT_CARD,
        holder_name=greeting.group(1).strip() if greeting else "",
        account_suffix=card.group(1) if card else "",
    )


def _itau_statement(text: str) -> StatementInfo:
    cpf = _CPF_FULL_RE.search(text)
    account = _ITAU_ACCOUNT_RE.search(text)
    period = _ITAU_PERIOD_RE.search(text)
    info = StatementInfo(
        source_type=ImportSourceType.PDF_ITAU_EXTRATO,
        bank_name="Itaú",
        holder_name=_first_line(text),
        holder_document=_masked_cpf(cpf) if cpf else "",
        agency=account.group(1) if account else "",
        account_suffix=_suffix(account.group(2)) if account else "",
    )
    if not period:
        return info
    d1, m1, y1, d2, m2, y2 = (int(part) for part in period.groups())
    return replace(info, period_start=date(y1, m1, d1), period_end=date(y2, m2, d2))


def identify_pdf_text(text: str) -> StatementInfo:
    lowered = text.lower()
    if "informe de rendimentos" in lowered:
        raise ReaderError(
            "Esse arquivo é um informe de rendimentos, não um extrato. "
            "Envie o extrato ou a fatura do período."
        )
    if "data de vencimento:" in lowered and "fatura" in lowered:
        return _nubank_invoice(text)
    if "VALORES EM R$" in text and "Saldo inicial" in text:
        return _nubank_statement(text)
    if "extrato conta corrente" in lowered and _ITAU_ACCOUNT_RE.search(text):
        return _itau_statement(text)
    raise ReaderError(UNSUPPORTED)


def _identify_ofx(raw: bytes) -> StatementInfo:
    try:
        account = OfxParser.parse(io.BytesIO(raw)).account
    except Exception as exc:  # noqa: BLE001 - ofxparse raises varied errors
        raise ReaderError("Não consegui abrir esse arquivo OFX.") from exc
    if account is None:
        raise ReaderError("Esse arquivo OFX não tem dados de conta.")
    institution = getattr(account, "institution", None)
    return StatementInfo(
        source_type=ImportSourceType.OFX,
        bank_name=(getattr(institution, "organization", "") or "Banco não informado"),
        agency=(getattr(account, "branch_id", "") or "")[:10],
        account_suffix=_suffix(getattr(account, "account_id", "") or ""),
    )


def _identify_csv(raw: bytes) -> StatementInfo:
    try:
        header = raw.decode("utf-8-sig").splitlines()[0]
    except (UnicodeDecodeError, IndexError) as exc:
        raise ReaderError(UNSUPPORTED) from exc
    columns = {name.strip().lower() for name in header.split(",")}
    if not REQUIRED_COLUMNS <= columns:
        raise ReaderError(
            "A planilha CSV precisa das colunas date, description e amount."
        )
    return StatementInfo(
        source_type=ImportSourceType.CSV, bank_name="Planilha importada"
    )


def identify(raw: bytes, filename: str) -> StatementInfo:
    """Content decides the type; the extension only disambiguates CSV."""
    check_file_size(raw)
    if raw.startswith(b"%PDF"):
        return identify_pdf_text(extract_pdf_text(raw))
    head = raw[:2000].upper()
    if b"OFXHEADER" in head or b"<OFX>" in head:
        return _identify_ofx(raw)
    if filename.lower().endswith(".csv"):
        return _identify_csv(raw)
    raise ReaderError(UNSUPPORTED)


def _name_tokens(name: str) -> list[str]:
    folded = unicodedata.normalize("NFD", name).encode("ascii", "ignore").decode()
    return [t for t in folded.lower().split() if t not in _NAME_PARTICLES]


def holder_matches(user_name: str, holder_name: str) -> bool | None:
    """True/False when the names settle it, None when they cannot."""
    user, holder = _name_tokens(user_name), _name_tokens(holder_name)
    if not user or not holder:
        return None
    if user[0] != holder[0]:
        return False
    # A first name alone is not enough to say the statement is theirs.
    if len(user) < 2 or len(holder) < 2:
        return None
    return user[-1] in holder
