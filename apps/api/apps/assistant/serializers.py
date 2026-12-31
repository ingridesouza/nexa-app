from rest_framework import serializers

from apps.imports.serializers import ImportSerializer

from .models import ChatItem, ProposedAction

MAX_MESSAGE_CHARS = 4000
MAX_FILES = 10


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
    files = serializers.ListField(
        child=serializers.FileField(),
        required=False,
        max_length=MAX_FILES,
        error_messages={"max_length": f"Anexe no máximo {MAX_FILES} arquivos por vez."},
    )

    def validate(self, attrs):
        if not attrs.get("text") and not attrs.get("files"):
            raise serializers.ValidationError("Escreva algo ou anexe um arquivo.")
        return attrs


class ConsentSerializer(serializers.Serializer):
    granted = serializers.BooleanField()
