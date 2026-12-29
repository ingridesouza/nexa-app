from django.urls import path

from .views import (
    ImportDetailView,
    ImportFormatsView,
    ImportListCreateView,
    ImportTransactionsView,
)

urlpatterns = [
    path("imports", ImportListCreateView.as_view(), name="imports"),
    path("imports/formats", ImportFormatsView.as_view(), name="import-formats"),
    path("imports/<uuid:pk>", ImportDetailView.as_view(), name="import-detail"),
    path(
        "imports/<uuid:pk>/transactions",
        ImportTransactionsView.as_view(),
        name="import-transactions",
    ),
]
