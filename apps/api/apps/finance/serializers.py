from django.db.models import Q
from rest_framework import serializers

from .models import Category, CategoryKind, Transaction


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "kind", "icon", "is_default", "created_at", "updated_at")


class CategoryCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("name", "kind", "icon")

    def validate_kind(self, value):
        if value not in CategoryKind.values:
            raise serializers.ValidationError("Tipo invalido. Use INCOME ou EXPENSE.")
        return value


class CategoryUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("name", "kind", "icon")

    def validate_kind(self, value):
        if value not in CategoryKind.values:
            raise serializers.ValidationError("Tipo invalido. Use INCOME ou EXPENSE.")
        return value


class TransactionSerializer(serializers.ModelSerializer):
    category_name = serializers.SerializerMethodField()

    class Meta:
        model = Transaction
        fields = (
            "id",
            "kind",
            "amount",
            "category",
            "category_name",
            "occurred_at",
            "note",
            "created_at",
            "updated_at",
        )

    def get_category_name(self, obj):
        if not obj.category:
            return "Sem categoria"
        return obj.category.name


class TransactionCreateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = ("kind", "amount", "category", "occurred_at", "note")

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get("request")
        if request and request.user and request.user.is_authenticated:
            self.fields["category"].queryset = Category.objects.filter(
                Q(user=request.user) | Q(user__isnull=True, is_default=True)
            )

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Informe um valor maior que zero.")
        return value

    def validate_kind(self, value):
        if value not in CategoryKind.values:
            raise serializers.ValidationError("Tipo invalido. Use INCOME ou EXPENSE.")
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
                raise serializers.ValidationError("Categoria invalida para este usuario.")
        return value
