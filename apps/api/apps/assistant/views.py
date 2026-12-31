from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView

from apps.core import ai
from apps.imports.readers.base import MAX_FILE_SIZE_BYTES
from apps.imports.readers.statement import accepted_formats

from . import services
from .models import Conversation, ProposedAction
from .serializers import (
    ActionSerializer,
    ChatItemSerializer,
    ConsentSerializer,
    MessageSerializer,
)

HISTORY_LIMIT = 100


class MessageThrottle(UserRateThrottle):
    """Each message may cost an AI call."""

    scope = "assistant_message"
    rate = "60/hour"


class StillAnswering(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "Ainda estou respondendo a mensagem anterior."


def _state(user) -> dict:
    services.discard_old_statements(user)
    conversation = services.current_conversation(user)
    items = []
    if conversation:
        recent = (
            conversation.items.select_related("import_batch__account")
            .prefetch_related("actions")
            .order_by("-position")[:HISTORY_LIMIT]
        )
        items = ChatItemSerializer(list(recent)[::-1], many=True).data
    provider = ai.active_provider()
    consented = ai.has_consent(user, provider)
    return {
        "configured": provider is not None,
        "consented": consented,
        "consent_text": services.CONSENT_TEXT[provider.name] if provider else None,
        "formats": accepted_formats(provider if consented else None),
        "items": items,
    }


class AssistantView(APIView):
    def get(self, request):
        return Response(_state(request.user))


class ProgressView(APIView):
    def get(self, request):
        return Response({"steps": services.current_step(request.user)})


class ConsentView(APIView):
    def post(self, request):
        serializer = ConsentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        provider = ai.active_provider()
        granted = serializer.validated_data["granted"] and provider is not None
        user.assistant_consent_at = timezone.now() if granted else None
        user.assistant_consent_provider = provider.name if granted else ""
        user.save(
            update_fields=[
                "assistant_consent_at",
                "assistant_consent_provider",
                "updated_at",
            ]
        )
        return Response(_state(user))


class MessageView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    throttle_classes = [MessageThrottle]

    def post(self, request):
        serializer = MessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        uploads = serializer.validated_data.get("files", [])
        too_big = [u.name for u in uploads if u.size > MAX_FILE_SIZE_BYTES]
        if too_big:
            raise ValidationError(
                {"files": [f"{too_big[0]} passa do limite de 10 MB."]}
            )
        try:
            items = services.send_message(
                request.user, serializer.validated_data["text"], uploads
            )
        except services.Busy as exc:
            raise StillAnswering from exc
        return Response(
            {"items": ChatItemSerializer(items, many=True).data},
            status=status.HTTP_201_CREATED,
        )


class ActionView(APIView):
    approve = False

    def post(self, request, pk):
        action = get_object_or_404(ProposedAction, id=pk, user=request.user)
        action = services.decide(request.user, action, self.approve)
        return Response(ActionSerializer(action).data)


class ConversationView(APIView):
    def delete(self, request):
        Conversation.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
