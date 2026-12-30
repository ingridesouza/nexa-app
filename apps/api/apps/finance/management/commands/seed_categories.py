from django.core.management.base import BaseCommand

from apps.finance.models import Category, CategoryKind

DEFAULT_CATEGORIES = {
    CategoryKind.EXPENSE: [
        "Alimentação",
        "Transporte",
        "Moradia",
        "Contas",
        "Saúde",
        "Educação",
        "Lazer",
        "Outros",
    ],
    CategoryKind.INCOME: [
        "Salário",
        "Freelance",
        "Presente",
        "Outros",
    ],
}


class Command(BaseCommand):
    help = "Cria categorias padrao do Nexa (idempotente)."

    def handle(self, *args, **options):
        created = 0
        for kind, names in DEFAULT_CATEGORIES.items():
            for name in names:
                _, was_created = Category.objects.get_or_create(
                    user=None,
                    is_default=True,
                    kind=kind,
                    name=name,
                    defaults={"icon": ""},
                )
                if was_created:
                    created += 1
        self.stdout.write(self.style.SUCCESS(f"Categorias criadas: {created}"))
