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


# How banks start a line, and what to call it for the person.
_CHANNELS = tuple(
    (re.compile(pattern, re.IGNORECASE), label)
    for pattern, label in (
        (r"transfer[êe]ncia enviada pelo pix", "Pix enviado"),
        (r"transfer[êe]ncia recebida pelo pix", "Pix recebido"),
        (r"reembolso recebido pelo pix", "Pix recebido"),
        (r"transfer[êe]ncia enviada", "Transferência enviada"),
        (r"transfer[êe]ncia recebida", "Transferência recebida"),
        (r"pix enviado", "Pix enviado"),
        (r"pix recebido", "Pix recebido"),
        (r"compra no d[ée]bito(?: via nupay)?", "Débito"),
        (r"compra no cr[ée]dito", "Crédito"),
        (r"pagamento de boleto efetuado", "Boleto"),
        (r"estorno", "Estorno"),
    )
)
_INVESTMENT = re.compile(
    r"^(aplica[çc][ãa]o|resgate|dinheiro (guardado|resgatado))\b", re.IGNORECASE
)
_COMPANY_ROOT = re.compile(r"^\d{2}\.\d{3}\.\d{3}\s+")
_PARTICLES = {"de", "da", "do", "das", "dos", "e"}


def describe(description: str) -> tuple[str, str]:
    """(who or where, how it was paid). The bank's line stays stored as it came;
    this is only what the person reads.
    """
    for pattern, channel in _CHANNELS:
        found = pattern.match(description)
        if not found:
            continue
        rest = description[found.end() :].lstrip(" -·:|")
        name = _COMPANY_ROOT.sub("", re.split(r"\s+[-|]\s+", rest)[0]).strip()
        return (_readable(name), channel) if name else (description, channel)
    return description, ""


def is_investment_move(description: str) -> bool:
    """Money going to or coming back from the person's own investment."""
    return bool(_INVESTMENT.match(description.strip()))


def _readable(name: str) -> str:
    if not name.isupper():
        return name
    words = name.lower().split()
    return " ".join(w if w in _PARTICLES else w.capitalize() for w in words)
