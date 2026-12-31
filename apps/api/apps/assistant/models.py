import uuid

from django.conf import settings
from django.db import models


class TimestampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Conversation(TimestampedModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="conversations",
    )
    # What is replayed to the model, exactly as sent and received. Append only:
    # editing an earlier turn invalidates the model's later reasoning.
    history = models.JSONField(default=list, blank=True)
    # A history can only be replayed to the service that produced it.
    provider = models.CharField(max_length=20, blank=True)
    # Set while a reply is being written, so two messages never interleave.
    busy_until = models.DateTimeField(null=True, blank=True)
    # Short phrases about the step being done, shown while the person waits.
    progress = models.JSONField(default=list, blank=True)


class ItemRole(models.TextChoices):
    USER = "USER", "Usuário"
    ASSISTANT = "ASSISTANT", "Nilo"
    NOTICE = "NOTICE", "Aviso do app"  # written by code, never by the model


class ChatItem(TimestampedModel):
    """One thing shown in the chat."""

    conversation = models.ForeignKey(
        Conversation, on_delete=models.CASCADE, related_name="items"
    )
    role = models.CharField(max_length=10, choices=ItemRole.choices)
    text = models.TextField(blank=True)
    attachment_name = models.CharField(max_length=120, blank=True)
    import_batch = models.ForeignKey(
        "imports.Import",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
    position = models.PositiveIntegerField()

    class Meta:
        ordering = ["position"]


class ActionKind(models.TextChoices):
    ADD_TRANSACTIONS = "ADD_TRANSACTIONS", "Registrar movimentações"
    SET_CATEGORIES = "SET_CATEGORIES", "Organizar categorias"
    SET_BUDGETS = "SET_BUDGETS", "Definir limites"
    UPDATE_PROFILE = "UPDATE_PROFILE", "Atualizar perfil"
    IMPORT_STATEMENT = "IMPORT_STATEMENT", "Gravar extrato"
    SAVE_INVESTMENT = "SAVE_INVESTMENT", "Cadastrar o que está guardado"
    INVESTMENT_MOVE = "INVESTMENT_MOVE", "Registrar guardado ou resgate"
    SET_RESERVE_GOAL = "SET_RESERVE_GOAL", "Meta da reserva"


class ActionStatus(models.TextChoices):
    PENDING = "PENDING", "Aguardando"
    DONE = "DONE", "Feito"
    REJECTED = "REJECTED", "Recusado"
    EXPIRED = "EXPIRED", "Expirado"
    FAILED = "FAILED", "Não deu certo"


class ProposedAction(TimestampedModel):
    """A change the assistant wants to make. Only the user's tap runs it."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="proposed_actions",
    )
    item = models.ForeignKey(ChatItem, on_delete=models.CASCADE, related_name="actions")
    kind = models.CharField(max_length=20, choices=ActionKind.choices)
    payload = models.JSONField()
    # Exactly what the user sees and approves, written by code from the payload.
    title = models.CharField(max_length=120)
    lines = models.JSONField(default=list)
    status = models.CharField(
        max_length=10, choices=ActionStatus.choices, default=ActionStatus.PENDING
    )
    # Whether the model has been told what the user decided.
    reported = models.BooleanField(default=False)

    class Meta:
        ordering = ["created_at"]


class AgentRun(TimestampedModel):
    """What one reply cost. Holds no conversation content."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="agent_runs",
    )
    model = models.CharField(max_length=60)
    succeeded = models.BooleanField(default=True)
    steps = models.PositiveSmallIntegerField(default=0)
    tools = models.JSONField(default=list)
    input_tokens = models.PositiveIntegerField(default=0)
    cache_read_tokens = models.PositiveIntegerField(default=0)
    cache_write_tokens = models.PositiveIntegerField(default=0)
    output_tokens = models.PositiveIntegerField(default=0)
    duration_ms = models.PositiveIntegerField(default=0)
