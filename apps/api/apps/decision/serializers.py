from django.utils.translation import gettext_lazy as _
from rest_framework import serializers


class DecisionCheckSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=12, decimal_places=2)
    month = serializers.CharField(required=False, allow_blank=True)
    category_id = serializers.UUIDField(required=False, allow_null=True)

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError(_("Informe um valor maior que zero."))
        return value
