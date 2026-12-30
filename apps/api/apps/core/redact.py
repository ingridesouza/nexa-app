"""Removes documents and account numbers before text goes to the model.

Money amounts survive: they carry a decimal comma or dot and short groups.
"""

import re

_PATTERNS = (
    # CNPJ and CPF, full or masked by the bank.
    re.compile(r"\d{2}\.\d{3}\.\d{3}/\d{4}-\d{2}"),
    re.compile(r"[\d•*]{3}\.[\d•*]{3}\.[\d•*]{3}-[\d•*]{2}"),
    re.compile(r"(?<!\d)(?:\d{14}|\d{11})(?!\d)"),
    # "Conta: 12345-6", "Agência 0001", card endings.
    re.compile(r"(?i)\b(?:conta|ag[êe]ncia)\s*:?\s*\d[\d.\-]*"),
    re.compile(r"(?<!\d)\d{4,}-[\dXx](?!\d)"),
    re.compile(r"[•*]{2,}\s?\d{4}"),
)


def redact(text: str) -> str:
    for pattern in _PATTERNS:
        text = pattern.sub("[oculto]", text)
    return text
