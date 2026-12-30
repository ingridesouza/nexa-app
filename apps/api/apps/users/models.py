import uuid

from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, email: str, password: str | None = None, **extra_fields):
        if not email:
            raise ValueError("O e-mail e obrigatorio")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email: str, password: str | None = None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser precisa de is_staff=True")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser precisa de is_superuser=True")

        return self.create_user(email, password, **extra_fields)


class FinancialGoal(models.TextChoices):
    SAVE = "save", "Guardar dinheiro"
    DEBT = "debt", "Sair das dividas"
    ORGANIZE = "organize", "Organizar os gastos"
    INVEST = "invest", "Comecar a investir"
    OTHER = "other", "Outro"


class ReminderFrequency(models.TextChoices):
    DAILY = "daily", "Todo dia"
    WEEKLY = "weekly", "Toda semana"
    MONTHLY = "monthly", "So o resumo do mes"


BRAZIL_STATES = (
    "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO"
).split()


class Language(models.TextChoices):
    # Only add a language once the whole app is translated into it.
    PT_BR = "pt-BR", "Portugues (Brasil)"


class User(AbstractBaseUser, PermissionsMixin):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=80, blank=True)
    nickname = models.CharField(max_length=30, blank=True)
    phone_number = models.CharField(max_length=20, blank=True)
    country = models.CharField(max_length=60, blank=True, default="Brasil")
    state = models.CharField(max_length=2, blank=True)
    city = models.CharField(max_length=100, blank=True)
    language = models.CharField(
        max_length=10, choices=Language.choices, default=Language.PT_BR
    )
    bio = models.TextField(blank=True, max_length=240)
    avatar_url = models.URLField(blank=True)
    birth_date = models.DateField(blank=True, null=True)
    timezone = models.CharField(max_length=64, blank=True, default="America/Bahia")
    monthly_income = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )
    financial_goals = models.JSONField(default=list, blank=True)
    reminder_frequency = models.CharField(
        max_length=20, choices=ReminderFrequency.choices, blank=True
    )
    briefing_completed_at = models.DateTimeField(null=True, blank=True)
    # Permission to send data to the assistant, tied to the company that was
    # named when the user gave it.
    assistant_consent_at = models.DateTimeField(null=True, blank=True)
    assistant_consent_provider = models.CharField(max_length=20, blank=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS: list[str] = []

    def __str__(self) -> str:
        return self.email
