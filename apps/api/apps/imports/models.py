import uuid

from django.conf import settings
from django.db import models


class ImportSourceType(models.TextChoices):
    CSV = "CSV", "CSV"
    OFX = "OFX", "OFX"
    PDF_NUBANK_EXTRATO = "PDF_NUBANK_EXTRATO", "Extrato Nubank (PDF)"
    PDF_NUBANK_FATURA = "PDF_NUBANK_FATURA", "Fatura Nubank (PDF)"
    PDF_ITAU_EXTRATO = "PDF_ITAU_EXTRATO", "Extrato Itau (PDF)"
    AI_DOCUMENT = "AI_DOCUMENT", "Documento lido por IA"


class ImportStatus(models.TextChoices):
    RECEIVED = "RECEIVED", "Recebido"
    PROCESSING = "PROCESSING", "Processando"
    DONE = "DONE", "Concluido"
    FAILED = "FAILED", "Falhou"


class Import(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="imports",
    )
    account = models.ForeignKey(
        "finance.Account",
        on_delete=models.CASCADE,
        related_name="imports",
    )
    source_type = models.CharField(max_length=30, choices=ImportSourceType.choices)
    status = models.CharField(
        max_length=20, choices=ImportStatus.choices, default=ImportStatus.RECEIVED
    )
    file_hash = models.CharField(max_length=64, db_index=True)
    period_start = models.DateField(null=True, blank=True)
    period_end = models.DateField(null=True, blank=True)

    # Read from the statement itself. Documents are only ever stored masked.
    bank_name = models.CharField(max_length=60, blank=True)
    holder_name = models.CharField(max_length=120, blank=True)
    holder_document = models.CharField(max_length=24, blank=True)
    agency = models.CharField(max_length=10, blank=True)
    account_suffix = models.CharField(max_length=4, blank=True)
    holder_matches_user = models.BooleanField(null=True, blank=True)

    new_count = models.PositiveIntegerField(default=0)
    duplicate_count = models.PositiveIntegerField(default=0)
    transfer_count = models.PositiveIntegerField(default=0)
    review_count = models.PositiveIntegerField(default=0)

    error_code = models.CharField(max_length=60, blank=True)
    error_message = models.TextField(blank=True)
    needs_review = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            # Re-uploading the exact same file for the same account should
            # not create a second import - unless the earlier attempt
            # failed, in which case retrying after a fix must be allowed.
            models.UniqueConstraint(
                fields=["account", "file_hash"],
                condition=~models.Q(status=ImportStatus.FAILED),
                name="unique_import_file_hash_per_account",
            )
        ]

    def __str__(self) -> str:
        return f"{self.source_type} {self.account_id} {self.status}"


class BalanceCheckpoint(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    account = models.ForeignKey(
        "finance.Account",
        on_delete=models.CASCADE,
        related_name="balance_checkpoints",
    )
    import_batch = models.ForeignKey(
        Import,
        on_delete=models.CASCADE,
        related_name="balance_checkpoints",
    )
    checkpoint_date = models.DateField()
    statement_balance = models.DecimalField(max_digits=12, decimal_places=2)
    computed_balance = models.DecimalField(max_digits=12, decimal_places=2)
    difference = models.DecimalField(max_digits=12, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.account_id} {self.checkpoint_date} diff={self.difference}"
