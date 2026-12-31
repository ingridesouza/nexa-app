"""Gives a category to a movement from its description.

Runs on our server, with no outside service: first what the person already
chose for the same place, then common Brazilian merchant words.
"""

import re

from django.db.models import Q

from .models import Category, CategoryKind, Transaction
from .text import fold, place_key

_EXPENSE_RULES = {
    "Alimentação": r"supermerc|mercado(?!\s*(?:pago|livre))|mercadinho|atacad|hortifrut|"
    r"padaria|panificadora|acougue|restaurante|lanchonete|pizzaria|burger|"
    r"mc ?donald|\bifood|\brappi|cafeteria|sorveteria|\bassai\b|carrefour",
    "Transporte": r"\buber|\b99 ?(?:app|pop|tecnologia)|cabify|\bposto\b|combustiv|"
    r"gasolina|\bshell\b|ipiranga|estacionamento|pedagio|\bmetro\b|onibus",
    "Moradia": r"aluguel|condominio|imobiliaria|\biptu\b",
    "Contas": r"energia|eletric|coelba|\benel\b|cemig|copel|embasa|sabesp|saneamento|"
    r"internet|telecom|\bclaro\b|\bvivo\b|\btim\b|seguro",
    "Saúde": r"farmacia|drogaria|drogasil|pague menos|hospital|clinica|laboratorio|"
    r"odonto|dentista|unimed|hapvida|academia|smart ?fit",
    "Educação": r"escola|colegio|faculdade|universidade|\bcurso|livraria|udemy|alura",
    "Lazer": r"netflix|spotify|disney|prime video|hbo|youtube|cinema|ingresso|"
    r"\bsteam\b|playstation|xbox|\bhotel\b|airbnb|decolar|streaming",
}
_INCOME_RULES = {"Salário": r"salario|folha de pagamento|pro.?labore|proventos"}

_RULES = {
    CategoryKind.EXPENSE: {name: re.compile(p) for name, p in _EXPENSE_RULES.items()},
    CategoryKind.INCOME: {name: re.compile(p) for name, p in _INCOME_RULES.items()},
}


class Categorizer:
    """Built once per batch, so the person's history is read a single time."""

    def __init__(self, user):
        self.categories = {
            (c.kind, c.name): c
            for c in Category.objects.filter(
                Q(user=user) | Q(user__isnull=True, is_default=True)
            )
        }
        self.history = {}
        rows = (
            Transaction.objects.filter(user=user, category__isnull=False)
            .select_related("category")
            .order_by("updated_at")
        )
        for row in rows:
            key = place_key(row.note or row.original_description)
            if key:
                self.history[(row.kind, key)] = row.category

    def guess(self, description: str, kind: str, hint: str = "") -> Category | None:
        key = place_key(description)
        if not key:
            return None
        if (kind, key) in self.history:
            return self.history[(kind, key)]
        return self.by_rules(description, kind) or self.by_name(hint, kind)

    def by_name(self, name: str, kind: str) -> Category | None:
        """A suggestion counts only if it names a category the person has."""
        wanted = fold(name.strip())
        if wanted in ("", "outros"):
            return None
        return next(
            (
                category
                for (other, title), category in self.categories.items()
                if other == kind and fold(title) == wanted
            ),
            None,
        )

    def by_rules(self, description: str, kind: str) -> Category | None:
        text = fold(description)
        for name, pattern in _RULES[kind].items():
            if pattern.search(text):
                return self.categories.get((kind, name))
        return None


def set_category(user, transaction, category, apply_to_similar: bool) -> int:
    """Changes the category and, if asked, of every movement from the same place."""
    ids = [transaction.id]
    key = place_key(transaction.note or transaction.original_description)
    if apply_to_similar and key:
        ids = [
            row.id
            for row in Transaction.objects.filter(user=user, kind=transaction.kind)
            if place_key(row.note or row.original_description) == key
        ]
    updated = Transaction.objects.filter(user=user, id__in=ids)
    for row in updated:
        row.category = category
        row.save(update_fields=["category", "updated_at"])
    return len(ids)
