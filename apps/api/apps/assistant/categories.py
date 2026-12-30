"""Finds categories by name, the way a person writes them."""

import unicodedata

from apps.finance.services import create_category, list_categories


def _fold(name: str) -> str:
    plain = unicodedata.normalize("NFD", name).encode("ascii", "ignore").decode()
    return plain.strip().lower()


def find_category(user, name: str, kind: str):
    wanted = _fold(name)
    return next(
        (c for c in list_categories(user, kind=kind) if _fold(c.name) == wanted),
        None,
    )


def get_or_create_category(user, name: str, kind: str):
    return find_category(user, name, kind) or create_category(
        user, {"name": name, "kind": kind}
    )
