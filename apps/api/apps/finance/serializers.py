from django.db.models import Q
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from .models import (
    Account,
    AccountRole,
    AccountType,
    Budget,
    Category,
    CategoryKind,
    Transaction,
)
from .text import describe


class AccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = Account
        fields = (
            "id",
            "name",
            "institution",
            "role",
            "type",
            "is_active",
            "created_at",
            "updated_at",
        )


class AccountCreateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Account
        fields = ("name", "institution", "role", "type", "is_active")
        extra_kwargs = {"is_active": {"required": False}}

    def validate_role(self, value):
        if value not in AccountRole.values:
            raise serializers.ValidationError(
                _("Tipo de titular invalido. Use PF ou PJ.")
            )
        return value

    def validate_type(self, value):
        if value not in AccountType.values:
            raise serializers.ValidationError(_("Tipo de conta invalido."))
        return value


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = (
            "id",
            "name",
            "kind",
            "icon",
            "is_default",
            "created_at",
            "updated_at",
        )


class CategoryCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("name", "kind", "icon")

    def validate_kind(self, value):
        if value not in CategoryKind.values:
            raise serializers.ValidationError(
                _("Tipo invalido. Use INCOME ou EXPENSE.")
            )
        return value


class CategoryUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("name", "kind", "icon")

    def validate_kind(self, value):
        if value not in CategoryKind.values:
            raise serializers.ValidationError(
                _("Tipo invalido. Use INCOME ou EXPENSE.")
            )
        return value


class TransactionSerializer(serializers.ModelSerializer):
    category_name = serializers.SerializerMethodField()
    channel = serializers.SerializerMethodField()
    from_bank = serializers.SerializerMethodField()

    class Meta:
        model = Transaction
        fields = (
            "id",
            "kind",
            "amount",
            "category",
            "category_name",
            "channel",
            "occurred_at",
            "note",
            "nature",
            "set_aside",
            "from_bank",
            "created_at",
            "updated_at",
        )

    def get_from_bank(self, obj) -> bool:
        return bool(obj.original_description)

    def get_channel(self, obj):
        return describe(obj.original_description)[1]

    def get_category_name(self, obj):
        if not obj.category:
            return _("Sem categoria")
        return obj.category.name


class TransactionCreateUpdateSerializer(serializers.ModelSerializer):
    # Sent after the person is warned that a similar one exists.
    confirm_duplicate = serializers.BooleanField(required=False, write_only=True)

    class Meta:
        model = Transaction
        fields = (
            "kind",
            "amount",
            "category",
            "occurred_at",
            "note",
            "confirm_duplicate",
        )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get("request")
        if request and request.user and request.user.is_authenticated:
            self.fields["category"].queryset = Category.objects.filter(
                Q(user=request.user) | Q(user__isnull=True, is_default=True)
            )

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError(_("Informe um valor maior que zero."))
        return value

    def validate_kind(self, value):
        if value not in CategoryKind.values:
            raise serializers.ValidationError(
                _("Tipo invalido. Use INCOME ou EXPENSE.")
            )
        return value

    def validate_category(self, value):
        if value is None:
            return value
        request = self.context.get("request")
        if request and request.user and request.user.is_authenticated:
            allowed = Category.objects.filter(
                Q(user=request.user) | Q(user__isnull=True, is_default=True)
            ).filter(id=value.id)
            if not allowed.exists():
                raise serializers.ValidationError(
                    _("Categoria invalida para este usuario.")
                )
        return value


class BudgetSerializer(serializers.ModelSerializer):
    category_id = serializers.SerializerMethodField()
    category_name = serializers.SerializerMethodField()
    month = serializers.SerializerMethodField()

    class Meta:
        model = Budget
        fields = ("id", "category_id", "category_name", "month", "limit_amount")

    def get_category_id(self, obj):
        return str(obj.category_id) if obj.category_id else None

    def get_category_name(self, obj):
        if obj.category:
            return obj.category.name
        return _("Geral")

    def get_month(self, obj):
        return obj.month.strftime("%Y-%m")


class BudgetUpsertSerializer(serializers.Serializer):
    category_id = serializers.UUIDField(required=False, allow_null=True)
    month = serializers.CharField(
        error_messages={"required": _("Mes invalido. Use AAAA-MM.")}
    )
    limit_amount = serializers.DecimalField(max_digits=12, decimal_places=2)

    def validate_limit_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError(_("Informe um limite maior que zero."))
        return value


class TransactionCategorySerializer(serializers.Serializer):
    category = serializers.PrimaryKeyRelatedField(queryset=Category.objects.none())
    apply_to_similar = serializers.BooleanField(default=False)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        user = self.context["request"].user
        self.fields["category"].queryset = Category.objects.filter(
            Q(user=user) | Q(user__isnull=True, is_default=True)
        )
