from django.core.management.base import BaseCommand

from apps.finance.categorize import Categorizer
from apps.finance.models import Transaction, TransactionNature
from apps.finance.text import describe, is_investment_move


class Command(BaseCommand):
    help = (
        "Troca o texto do banco pelo nome de quem recebeu ou enviou nas "
        "movimentações já importadas e que ninguém editou (idempotente)."
    )

    def handle(self, *args, **options):
        changed = 0
        categorizers: dict = {}
        rows = Transaction.objects.filter(import_batch__isnull=False).select_related(
            "user", "category"
        )
        for row in rows:
            original = row.original_description
            fields = []
            if is_investment_move(original) and row.nature == TransactionNature.NORMAL:
                row.nature = TransactionNature.TRANSFER
                fields.append("nature")

            title = describe(original)[0]
            if row.note == original and title != original:
                categorizer = categorizers.setdefault(
                    row.user_id, Categorizer(row.user)
                )
                # A category the rules gave to the bank text is guessed again;
                # any other one was chosen by the person.
                if row.category in (None, categorizer.by_rules(original, row.kind)):
                    row.category = categorizer.by_rules(title, row.kind)
                    fields.append("category")
                row.note = title
                fields.append("note")

            if fields:
                row.save(update_fields=[*fields, "updated_at"])
                changed += 1
        self.stdout.write(self.style.SUCCESS(f"Movimentações ajustadas: {changed}"))
