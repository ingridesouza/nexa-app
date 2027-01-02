import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone


class CategoryKind(models.TextChoices):
    INCOME = "INCOME", "Entrada"
    EXPENSE = "EXPENSE", "Saida"


class AccountRole(models.TextChoices):
    PF = "PF", "Pessoa fisica"
    PJ = "PJ", "Pessoa juridica"


class AccountType(models.TextChoices):
    CHECKING = "CHECKING", "Conta corrente"
    CREDIT_CARD = "CREDIT_CARD", "Cartao de credito"
    RESERVE = "RESERVE", "Reserva"


class Account(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="accounts",
    )
    name = models.CharField(max_length=60)
    institution = models.CharField(max_length=60)
    role = models.CharField(max_length=2, choices=AccountRole.choices)
    type = models.CharField(max_length=20, choices=AccountType.choices)
    # Last digits read from a statement, to recognize the same account again.
    external_ref = models.CharField(max_length=4, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"{self.name} ({self.institution})"


class Category(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="categories",
    )
    name = models.CharField(max_length=60)
    kind = models.CharField(max_length=10, choices=CategoryKind.choices)
    icon = models.CharField(max_length=40, blank=True)
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return self.name


class TransactionNature(models.TextChoices):
    NORMAL = "NORMAL", "Normal"
    TRANSFER = "TRANSFER", "Transferencia"
    BILL_PAYMENT = "BILL_PAYMENT", "Pagamento de fatura"


class Transaction(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="transactions",
    )
    account = models.ForeignKey(
        Account,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="transactions",
    )
    kind = models.CharField(max_length=10, choices=CategoryKind.choices)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    category = models.ForeignKey(
        Category,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="transactions",
    )
    occurred_at = models.DateTimeField(default=timezone.now)
    note = models.CharField(max_length=255, blank=True)

    # Importacao (fase 1)
    import_batch = models.ForeignKey(
        "imports.Import",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="transactions",
    )
    original_description = models.CharField(max_length=255, blank=True)
    external_id = models.CharField(max_length=120, blank=True)
    dedup_hash = models.CharField(max_length=64, blank=True, db_index=True)
    # Money the person means to save or move to another account of theirs: it is
    # not spending, but it is no longer available.
    set_aside = models.BooleanField(default=False)
    nature = models.CharField(
        max_length=20,
        choices=TransactionNature.choices,
        default=TransactionNature.NORMAL,
    )
    transfer_pair = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def day(self):
        """The date it happened where the person is."""
        return timezone.localtime(self.occurred_at).date()

    def __str__(self) -> str:
        return f"{self.kind} {self.amount}"


class Budget(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="budgets",
    )
    category = models.ForeignKey(
        Category,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="budgets",
    )
    month = models.DateField()
    limit_amount = models.DecimalField(max_digits=12, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "category", "month"], name="unique_budget_per_month"
            )
        ]

    def __str__(self) -> str:
        return f"{self.user_id} {self.month} {self.limit_amount}"
