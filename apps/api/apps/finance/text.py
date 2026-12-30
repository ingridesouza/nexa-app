"""Reading the descriptions that banks print on statements."""

import re
import unicodedata

_INSTALLMENT = re.compile(
    r"\bparc(?:ela)?\.?\s*(\d{1,2})\s*(?:/|de)\s*(\d{1,2})\b", re.IGNORECASE
)


def fold(value: str) -> str:
    """Lower case without accents, to compare what people and banks write."""
    plain = unicodedata.normalize("NFD", value)
    return "".join(c for c in plain if not unicodedata.combining(c)).casefold()


def place_key(description: str) -> str:
    """Same shop with a different order number or date still groups together."""
    without_installment = _INSTALLMENT.sub(" ", description)
    return re.sub(r"[\d\W_]+", " ", fold(without_installment)).strip()


def installment(description: str) -> tuple[int, int] | None:
    """(current, total) for a purchase paid in parts, as card bills print it."""
    found = _INSTALLMENT.search(description)
    if not found:
        return None
    current, total = int(found.group(1)), int(found.group(2))
    return (current, total) if 0 < current <= total and total > 1 else None


def without_installment(description: str) -> str:
    return _INSTALLMENT.sub("", description).strip(" -·")
