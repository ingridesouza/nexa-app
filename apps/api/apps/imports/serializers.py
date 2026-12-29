from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from apps.finance.models import Account, Transaction

from .models import Import, ImportSourceType


class ImportSerializer(serializers.ModelSerializer):
    account_id = serializers.UUIDField(source="account.id", read_only=True)
    account_name = serializers.CharField(source="account.name", read_only=True)

    class Meta:
        model = Import
        fields = (
            "id",
            "account_id",
            "account_name",
            "bank_name",
            "holder_name",
            "holder_document",
            "agency",
            "account_suffix",
            "holder_matches_user",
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
    """Send only the file to have everything recognized from it, or send
    account_id and source_type together to choose them by hand.
    """

    account_id = serializers.UUIDField(required=False)
    # AI_DOCUMENT is chosen by the server, never by the client.
    source_type = serializers.ChoiceField(
        choices=[
            choice
            for choice in ImportSourceType.choices
            if choice[0] != ImportSourceType.AI_DOCUMENT
        ],
        required=False,
    )
    file = serializers.FileField()

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._account = None

    def validate(self, attrs):
        if ("account_id" in attrs) != ("source_type" in attrs):
            raise serializers.ValidationError(
                _("Informe a conta e o tipo juntos, ou envie só o arquivo.")
            )
        return attrs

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
