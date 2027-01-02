"""Money put aside: where it is, and every time it went in or came out.

A statement shows money leaving for an investment and coming back, never how
much is there. The balance is what the person says, moved by what happens after.
"""

import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone


class InvestmentType(models.TextChoices):
    PIGGY = "PIGGY", "Caixinha"
    FIXED = "FIXED", "CDB ou RDB"
    FUND = "FUND", "Fundo"
    TREASURY = "TREASURY", "Tesouro"
    SAVINGS = "SAVINGS", "Poupança"
    OTHER = "OTHER", "Outro"


class MoveKind(models.TextChoices):
    DEPOSIT = "DEPOSIT", "Guardado"
    WITHDRAWAL = "WITHDRAWAL", "Resgate"


class Access(models.TextChoices):
    """How soon the money can be used, which matters for an emergency."""

    NOW = "NOW", "Na hora"
    DAYS = "DAYS", "Em alguns dias"
    LOCKED = "LOCKED", "Só no vencimento"


class TimestampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Investment(TimestampedModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="investments",
    )
    name = models.CharField(max_length=60)
    institution = models.CharField(max_length=60)
    type = models.CharField(max_length=10, choices=InvestmentType.choices)
    is_reserve = models.BooleanField(default=False)
    balance = models.DecimalField(max_digits=12, decimal_places=2)
    # Moves before this day are already inside the balance the person gave.
    balance_on = models.DateField(default=timezone.localdate)
    # Blank means the person has not said.
    access = models.CharField(max_length=6, choices=Access.choices, blank=True)
    goal_amount = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )
    goal_on = models.DateField(null=True, blank=True)
    # The last goal that was reached before the person set the next one.
    goal_reached_amount = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )

    class Meta:
        ordering = ("institution", "name")

    def __str__(self) -> str:
        return f"{self.name} ({self.institution})"


class InvestmentMove(TimestampedModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="investment_moves",
    )
    investment = models.ForeignKey(
        Investment, on_delete=models.CASCADE, related_name="moves"
    )
    kind = models.CharField(max_length=10, choices=MoveKind.choices)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    occurred_on = models.DateField()
    # What the money taken out was for.
    category = models.ForeignKey(
        "finance.Category",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
    note = models.CharField(max_length=120, blank=True)
    # The statement line this move explains, when it came from one.
    transaction = models.OneToOneField(
        "finance.Transaction",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="investment_move",
    )
    # How much this move changed the balance, to undo it exactly.
    effect = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        ordering = ("-occurred_on", "-created_at")

    def __str__(self) -> str:
        return f"{self.kind} {self.amount}"


class BalanceRecord(TimestampedModel):
    """A balance the person gave on a day, and what it had gained since before."""

    investment = models.ForeignKey(
        Investment, on_delete=models.CASCADE, related_name="records"
    )
    day = models.DateField()
    balance = models.DecimalField(max_digits=12, decimal_places=2)
    earned = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    # Moves registered after this moment are not inside the balance.
    informed_at = models.DateTimeField()

    class Meta:
        ordering = ("day",)
        constraints = [
            models.UniqueConstraint(
                fields=("investment", "day"), name="one_balance_per_day"
            )
        ]

    def __str__(self) -> str:
        return f"{self.day} {self.balance}"


class ReserveGoal(TimestampedModel):
    """How big the emergency reserve should be: months of spending, or a value."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reserve_goal",
    )
    months = models.PositiveSmallIntegerField(default=6)
    amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)

    def __str__(self) -> str:
        return f"{self.user_id} {self.amount or self.months}"
