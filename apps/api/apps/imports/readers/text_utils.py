import io
import re
from datetime import date
from decimal import Decimal, InvalidOperation

import pdfplumber

from .base import MAX_PDF_PAGES, ReaderError, check_file_size

MONTH_ABBR = {
    "JAN": 1,
    "FEV": 2,
    "MAR": 3,
    "ABR": 4,
    "MAI": 5,
    "JUN": 6,
    "JUL": 7,
    "AGO": 8,
    "SET": 9,
    "OUT": 10,
    "NOV": 11,
    "DEZ": 12,
}

# BRL amount at the end of a line, e.g. "1.234,56", "1234,56", "-80,00",
# "+15,94" or "−R$ 10,00". The sign (regular hyphen-minus or Nubank's
# Unicode minus) must sit directly against the number or "R$" - never
# with a space in between, since a bare "- " before a trailing value is
# often just a dash separator in the statement text (e.g. between a
# masked document number and the amount), not a negative sign.
#
# The integer part is either fully grouped in 3s with dots
# ("\d{1,3}(?:\.\d{3})+") or has no dots at all ("\d+") - never a
# partial/malformed grouping. The "(?<!\d)" lookbehind stops the regex
# from starting mid-run of an ungrouped number: without it, "1234,56"
# would match "234,56" starting at the second digit, silently reading
# 234.56 instead of 1234.56 and leaking the leading "1" into whatever
# text precedes it.
_AMOUNT_RE = re.compile(r"(?<!\d)[+\-−]?(?:R\$\s*)?(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}")


def parse_brl_amount(text: str) -> Decimal:
    """Parses a single BRL-formatted amount, e.g. "1.234,56" -> 1234.56."""
    cleaned = text.strip().replace("R$", "").strip()
    cleaned = cleaned.replace("−", "-")
    sign = ""
    if cleaned and cleaned[0] in "+-":
        sign = cleaned[0] if cleaned[0] == "-" else ""
        cleaned = cleaned[1:]
    cleaned = cleaned.replace(".", "").replace(",", ".")
    try:
        value = Decimal(cleaned)
    except InvalidOperation as exc:
        raise ReaderError(f"Valor invalido: {text!r}") from exc
    return -value if sign == "-" else value


def find_trailing_amount(line: str) -> tuple[str, Decimal] | None:
    """If line ends with a BRL amount, returns (rest_of_line, amount)."""
    match = _AMOUNT_RE.search(line)
    if not match or match.end() != len(line):
        return None
    rest = line[: match.start()].rstrip()
    if rest.endswith("R$"):
        rest = rest[: -len("R$")].rstrip()
    return rest, parse_brl_amount(match.group())


def extract_pdf_text(raw: bytes) -> str:
    """Extracts and concatenates the text of every page of a PDF.

    Any failure (corrupted file, password-protected PDF, a non-PDF file
    renamed with a .pdf extension, etc.) is raised as a ReaderError, the
    one exception type every Reader promises to raise - callers must
    never see a raw pdfminer/pdfplumber exception. Also rejects oversized
    files and PDFs with an implausible number of pages before spending
    any real work on them (see MAX_FILE_SIZE_BYTES/MAX_PDF_PAGES).
    """
    check_file_size(raw)
    try:
        with pdfplumber.open(io.BytesIO(raw)) as pdf:
            if len(pdf.pages) > MAX_PDF_PAGES:
                raise ReaderError(
                    f"PDF com mais de {MAX_PDF_PAGES} paginas; isso nao parece "
                    "um extrato ou fatura."
                )
            return "\n".join(page.extract_text() or "" for page in pdf.pages)
    except ReaderError:
        raise
    except Exception as exc:  # noqa: BLE001 - pdfplumber raises varied errors
        raise ReaderError(f"Nao foi possivel ler o arquivo PDF: {exc}") from exc


def parse_day_month_year(day: str, month_abbr: str, year: str) -> date:
    month = MONTH_ABBR.get(month_abbr.upper())
    if month is None:
        raise ReaderError(f"Mes invalido: {month_abbr!r}")
    return date(int(year), month, int(day))
