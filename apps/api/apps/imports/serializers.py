from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from apps.finance.models import Account, Transaction

from .models import Import, ImportSourceType


class ImportSerializer(serializers.ModelSerializer):
    account_id = serializers.UUIDField(source="account.id", read_only=True)

    class Meta:
        model = Import
        fields = (
            "id",
            "account_id",
            "source_type",
            "status",
            "period_start",
            "period_end",
            "new_count",
            "duplicate_count",
            "transfer_count",
            "review_count",
            "needs_review",
            "error_code",
            "error_message",
            "created_at",
        )


class ImportCreateSerializer(serializers.Serializer):
    account_id = serializers.UUIDField()
    source_type = serializers.ChoiceField(choices=ImportSourceType.choices)
    file = serializers.FileField()

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._account = None

    def validate_account_id(self, value):
        request = self.context["request"]
        account = Account.objects.filter(user=request.user, id=value).first()
        if account is None:
            raise serializers.ValidationError(_("Conta nao encontrada."))
        self._account = account
        return value

    @property
    def account(self) -> Account:
        return self._account


class ImportTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = (
            "id",
            "kind",
            "amount",
            "occurred_at",
            "original_description",
            "nature",
            "category",
            "created_at",
        )
