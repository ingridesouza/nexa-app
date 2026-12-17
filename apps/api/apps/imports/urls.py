from django.urls import path

from .views import ImportDetailView, ImportListCreateView, ImportTransactionsView

urlpatterns = [
    path("imports", ImportListCreateView.as_view(), name="imports"),
    path("imports/<uuid:pk>", ImportDetailView.as_view(), name="import-detail"),
    path(
        "imports/<uuid:pk>/transactions",
        ImportTransactionsView.as_view(),
        name="import-transactions",
    ),
]
