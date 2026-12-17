import pytest

from apps.imports.readers.base import MAX_FILE_SIZE_BYTES, ReaderError, check_file_size
from apps.imports.readers.csv_reader import CSVReader


def test_check_file_size_accepts_small_file():
    check_file_size(b"small content")  # does not raise


def test_check_file_size_rejects_oversized_file():
    oversized = b"a" * (MAX_FILE_SIZE_BYTES + 1)
    with pytest.raises(ReaderError):
        check_file_size(oversized)


def test_csv_reader_rejects_oversized_file():
    header = b"date,description,amount\n"
    padding = b"2026-01-01,x,1.00\n" * ((MAX_FILE_SIZE_BYTES // 18) + 1)
    with pytest.raises(ReaderError):
        CSVReader().read(header + padding)
