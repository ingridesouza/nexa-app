from django.urls import path

from .views import (
    ActionView,
    AssistantView,
    ConsentView,
    ConversationView,
    MessageView,
    ProgressView,
)

urlpatterns = [
    path("assistant", AssistantView.as_view(), name="assistant"),
    path("assistant/progress", ProgressView.as_view(), name="assistant-progress"),
    path("assistant/consent", ConsentView.as_view(), name="assistant-consent"),
    path("assistant/messages", MessageView.as_view(), name="assistant-messages"),
    path(
        "assistant/conversation",
        ConversationView.as_view(),
        name="assistant-conversation",
    ),
    path(
        "assistant/actions/<uuid:pk>/confirm",
        ActionView.as_view(approve=True),
        name="assistant-confirm",
    ),
    path(
        "assistant/actions/<uuid:pk>/reject",
        ActionView.as_view(approve=False),
        name="assistant-reject",
    ),
]
