import re

from django.utils import timezone as django_timezone
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from .models import (
    BRAZIL_STATES,
    FinancialGoal,
    Language,
    ReminderFrequency,
    User,
)


def normalize_phone_number(value: str) -> str:
    cleaned = re.sub(r"[()\s-]", "", value)
    return cleaned


class MeSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "full_name",
            "nickname",
            "phone_number",
            "country",
            "state",
            "city",
            "language",
            "bio",
            "avatar_url",
            "birth_date",
            "timezone",
            "monthly_income",
            "financial_goals",
            "reminder_frequency",
            "briefing_completed_at",
            "created_at",
            "updated_at",
        )


class MeUpdateSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=80,
        error_messages={
            "max_length": _("Nome completo deve ter no maximo 80 caracteres.")
        },
    )
    nickname = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=30,
        error_messages={"max_length": _("Apelido deve ter no maximo 30 caracteres.")},
    )
    phone_number = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=20,
        error_messages={
            "max_length": _("Telefone deve ter no maximo 20 caracteres."),
            "blank": _("Telefone nao pode ser vazio."),
        },
    )
    country = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=60,
        error_messages={"max_length": _("Pais deve ter no maximo 60 caracteres.")},
    )
    bio = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=240,
        error_messages={"max_length": _("Bio deve ter no maximo 240 caracteres.")},
    )
    avatar_url = serializers.URLField(
        required=False,
        allow_blank=True,
        error_messages={"invalid": _("Informe uma URL valida para o avatar.")},
    )
    birth_date = serializers.DateField(
        required=False,
        allow_null=True,
        error_messages={"invalid": _("Data de nascimento invalida.")},
    )
    timezone = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=64,
        error_messages={"max_length": _("Timezone deve ter no maximo 64 caracteres.")},
    )
    city = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=100,
        error_messages={"max_length": _("Cidade deve ter no maximo 100 caracteres.")},
    )
    state = serializers.ChoiceField(
        choices=BRAZIL_STATES,
        required=False,
        allow_blank=True,
        error_messages={"invalid_choice": _("Estado invalido.")},
    )
    language = serializers.ChoiceField(
        choices=Language.choices,
        required=False,
        error_messages={"invalid_choice": _("Idioma ainda nao disponivel.")},
    )
    monthly_income = serializers.DecimalField(
        required=False,
        allow_null=True,
        max_digits=10,
        decimal_places=2,
        min_value=0,
        error_messages={
            "min_value": _("Renda mensal nao pode ser negativa."),
            "invalid": _("Informe um valor valido para a renda mensal."),
        },
    )
    financial_goals = serializers.ListField(
        child=serializers.ChoiceField(
            choices=FinancialGoal.choices,
            error_messages={"invalid_choice": _("Objetivo financeiro invalido.")},
        ),
        required=False,
        max_length=len(FinancialGoal.choices),
    )
    reminder_frequency = serializers.ChoiceField(
        choices=ReminderFrequency.choices,
        required=False,
        allow_blank=True,
        error_messages={"invalid_choice": _("Frequencia de lembrete invalida.")},
    )
    complete_briefing = serializers.BooleanField(
        write_only=True, required=False, default=False
    )

    class Meta:
        model = User
        fields = (
            "full_name",
            "nickname",
            "phone_number",
            "country",
            "state",
            "city",
            "language",
            "bio",
            "avatar_url",
            "birth_date",
            "timezone",
            "monthly_income",
            "financial_goals",
            "reminder_frequency",
            "complete_briefing",
        )

    def validate_full_name(self, value: str) -> str:
        return value.strip()

    def validate_nickname(self, value: str) -> str:
        return value.strip()

    def validate_country(self, value: str) -> str:
        return value.strip()

    def validate_timezone(self, value: str) -> str:
        return value.strip()

    def validate_city(self, value: str) -> str:
        return value.strip()

    def validate_financial_goals(self, value: list[str]) -> list[str]:
        return list(dict.fromkeys(value))

    def update(self, instance: User, validated_data: dict) -> User:
        complete_briefing = validated_data.pop("complete_briefing", False)
        instance = super().update(instance, validated_data)
        if complete_briefing and instance.briefing_completed_at is None:
            instance.briefing_completed_at = django_timezone.now()
            instance.save(update_fields=["briefing_completed_at"])
        return instance

    def validate_phone_number(self, value: str) -> str:
        if value == "":
            return ""
        cleaned = normalize_phone_number(value)
        if cleaned.startswith("+"):
            if "+" in cleaned[1:]:
                raise serializers.ValidationError(
                    _("Informe um telefone valido com numeros e opcional +.")
                )
            digits = cleaned[1:]
        else:
            digits = cleaned
        if not digits.isdigit():
            raise serializers.ValidationError(
                _("Informe um telefone valido com numeros e opcional +.")
            )
        if len(digits) < 8 or len(digits) > 15:
            raise serializers.ValidationError(
                _("Telefone deve ter entre 8 e 15 digitos.")
            )
        return cleaned


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    full_name = serializers.CharField(required=False, allow_blank=True, max_length=80)

    class Meta:
        model = User
        fields = ("id", "email", "password", "full_name")

    def create(self, validated_data):
        password = validated_data.pop("password")
        return User.objects.create_user(password=password, **validated_data)
