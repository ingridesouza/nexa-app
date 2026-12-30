from rest_framework import serializers

from apps.imports.serializers import ImportSerializer

from .models import ChatItem, ProposedAction

MAX_MESSAGE_CHARS = 4000


class ActionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProposedAction
        fields = ("id", "kind", "title", "lines", "status")


class ChatItemSerializer(serializers.ModelSerializer):
    statement = ImportSerializer(source="import_batch", read_only=True)
    actions = ActionSerializer(many=True, read_only=True)

    class Meta:
        model = ChatItem
        fields = (
            "id",
            "role",
            "text",
            "attachment_name",
            "statement",
            "actions",
            "created_at",
        )


class MessageSerializer(serializers.Serializer):
    text = serializers.CharField(
        required=False, allow_blank=True, max_length=MAX_MESSAGE_CHARS, default=""
    )
    file = serializers.FileField(required=False)

    def validate(self, attrs):
        if not attrs.get("text") and "file" not in attrs:
            raise serializers.ValidationError("Escreva algo ou anexe um arquivo.")
        return attrs


class ConsentSerializer(serializers.Serializer):
    granted = serializers.BooleanField()
