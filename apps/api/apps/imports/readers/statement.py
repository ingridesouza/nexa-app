"""Turns an attached file, with no hints from the user, into statement data."""

from ..models import ImportSourceType
from . import ai_reader
from .base import ReaderError, ReadResult, check_file_size
from .csv_reader import CSVReader
from .identify import StatementInfo, identify
from .itau_extrato import ItauExtratoReader
from .nubank_extrato import NubankExtratoReader
from .nubank_fatura import NubankFaturaReader
from .ofx_reader import OFXReader

READER_BY_SOURCE_TYPE = {
    ImportSourceType.CSV: CSVReader,
    ImportSourceType.OFX: OFXReader,
    ImportSourceType.PDF_NUBANK_EXTRATO: NubankExtratoReader,
    ImportSourceType.PDF_NUBANK_FATURA: NubankFaturaReader,
    ImportSourceType.PDF_ITAU_EXTRATO: ItauExtratoReader,
}

TRY_LATER = "Não consegui ler o arquivo agora. Tente de novo em alguns minutos."


def detect_media_type(raw: bytes) -> str | None:
    """By content, never by the name the client sent."""
    if raw.startswith(b"%PDF"):
        return "application/pdf"
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if raw.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return "image/webp"
    return None


def _read_locally(raw: bytes, filename: str) -> tuple[StatementInfo, ReadResult]:
    info = identify(raw, filename)
    return info, READER_BY_SOURCE_TYPE[info.source_type]().read(raw)


def read_statement(raw: bytes, filename: str) -> tuple[StatementInfo, ReadResult]:
    """OFX and CSV are already structured data, so code reads them exactly and
    nothing leaves the server. PDFs and photos go to Claude when it is
    configured; the local PDF readers cover its absence or an outage.
    """
    check_file_size(raw)
    media_type = detect_media_type(raw)
    is_image = bool(media_type) and media_type.startswith("image/")

    if media_type and ai_reader.is_enabled():
        try:
            return ai_reader.read_with_ai(raw, media_type)
        except ai_reader.AIUnavailable as exc:
            if is_image:
                raise ReaderError(TRY_LATER) from exc
            try:
                return _read_locally(raw, filename)
            except ReaderError:
                raise ReaderError(TRY_LATER) from exc

    if is_image:
        raise ReaderError("Ainda não consigo ler fotos. Envie o PDF, OFX ou CSV.")
    return _read_locally(raw, filename)


def accepted_formats() -> dict:
    """What the app may offer to attach, given how the server is configured."""
    extensions = [".pdf", ".ofx", ".csv"]
    mime_types = [
        "application/pdf",
        "application/x-ofx",
        "application/ofx",
        "application/vnd.intu.qfx",
        "text/csv",
        "text/comma-separated-values",
        # Android often reports OFX and CSV as generic files.
        "application/octet-stream",
    ]
    if ai_reader.is_enabled():
        extensions += [".jpg", ".jpeg", ".png", ".webp"]
        mime_types += ["image/jpeg", "image/png", "image/webp"]
        description = (
            "PDF ou foto do extrato ou da fatura, de qualquer banco. "
            "Também OFX e CSV."
        )
    else:
        description = (
            "PDF de extrato ou fatura do Nubank e PDF de extrato do Itaú. "
            "OFX e CSV de qualquer banco."
        )
    return {
        "extensions": extensions,
        "mime_types": mime_types,
        "description": description,
        "uses_ai": ai_reader.is_enabled(),
    }
