from decimal import Decimal

from django.db.models import Q
from django.utils import timezone
from rest_framework import serializers

from apps.finance.models import Category, CategoryKind

from .models import Access, Investment, InvestmentType, MoveKind

MIN_AMOUNT = Decimal("0.01")


def _expense_categories(user):
    return Category.objects.filter(
        Q(user=user) | Q(user__isnull=True, is_default=True),
        kind=CategoryKind.EXPENSE,
    )


class InvestmentSerializer(serializers.ModelSerializer):
    type = serializers.ChoiceField(choices=InvestmentType.choices)
    balance = serializers.DecimalField(
        max_digits=12, decimal_places=2, min_value=Decimal("0.00")
    )

    access = serializers.ChoiceField(
        choices=Access.choices, required=False, allow_blank=True
    )
    goal_amount = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=MIN_AMOUNT,
        required=False,
        allow_null=True,
    )
    goal_on = serializers.DateField(required=False, allow_null=True)
    # Says the new balance fixes a typing mistake, so it is not counted as gain.
    correction = serializers.BooleanField(required=False, write_only=True)

    class Meta:
        model = Investment
        fields = (
            "name",
            "institution",
            "type",
            "is_reserve",
            "balance",
            "access",
            "goal_amount",
            "goal_on",
            "correction",
        )

    def validate_goal_on(self, value):
        unchanged = self.instance is not None and value == self.instance.goal_on
        if value and value <= timezone.localdate() and not unchanged:
            raise serializers.ValidationError("Escolha um prazo no futuro.")
        return value


class _OwnCategory(serializers.Serializer):
    """Only the person's own or the default expense categories are accepted."""

    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.none(), required=False, allow_null=True
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["category"].queryset = _expense_categories(
            self.context["request"].user
        )


class MoveSerializer(_OwnCategory):
    kind = serializers.ChoiceField(choices=MoveKind.choices)
    amount = serializers.DecimalField(
        max_digits=12, decimal_places=2, min_value=MIN_AMOUNT
    )
    date = serializers.DateField(required=False)
    note = serializers.CharField(max_length=120, required=False, allow_blank=True)

    def validate_date(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError("A data não pode ser no futuro.")
        return value


class LineSerializer(_OwnCategory):
    investment = serializers.PrimaryKeyRelatedField(queryset=Investment.objects.none())

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["investment"].queryset = Investment.objects.filter(
            user=self.context["request"].user
        )


class ReserveGoalSerializer(serializers.Serializer):
    months = serializers.IntegerField(min_value=1, max_value=36, required=False)
    amount = serializers.DecimalField(
        max_digits=12, decimal_places=2, min_value=MIN_AMOUNT, required=False
    )

    def validate(self, attrs):
        if len(attrs) != 1:
            raise serializers.ValidationError("Informe os meses ou o valor.")
        return attrs
