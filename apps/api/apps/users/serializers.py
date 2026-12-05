import re

from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from .models import User


def normalize_phone_number(value: str) -> str:
    cleaned = re.sub(r"[()\s-]", "", value)
    return cleaned


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "email", "created_at", "updated_at")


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
            "bio",
            "avatar_url",
            "birth_date",
            "timezone",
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

    class Meta:
        model = User
        fields = (
            "full_name",
            "nickname",
            "phone_number",
            "country",
            "bio",
            "avatar_url",
            "birth_date",
            "timezone",
        )

    def validate_full_name(self, value: str) -> str:
        return value.strip()

    def validate_nickname(self, value: str) -> str:
        return value.strip()

    def validate_country(self, value: str) -> str:
        return value.strip()

    def validate_timezone(self, value: str) -> str:
        return value.strip()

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
