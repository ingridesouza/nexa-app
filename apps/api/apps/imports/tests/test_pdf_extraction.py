import pytest

from apps.imports.readers.base import ReaderError
from apps.imports.readers.itau_extrato import ItauExtratoReader
from apps.imports.readers.nubank_extrato import NubankExtratoReader
from apps.imports.readers.nubank_fatura import NubankFaturaReader
from apps.imports.readers.text_utils import extract_pdf_text

NOT_A_PDF = b"this is not a pdf file at all"


def test_extract_pdf_text_raises_reader_error_on_garbage_bytes():
    with pytest.raises(ReaderError):
        extract_pdf_text(NOT_A_PDF)


@pytest.mark.parametrize(
    "reader_class",
    [NubankExtratoReader, NubankFaturaReader, ItauExtratoReader],
)
def test_pdf_readers_raise_reader_error_on_invalid_file(reader_class):
    with pytest.raises(ReaderError):
        reader_class().read(NOT_A_PDF)
