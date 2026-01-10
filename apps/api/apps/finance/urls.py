from django.urls import path

from .views import CategoryDetailView, CategoryListCreateView, MonthSummaryView, TransactionDetailView, TransactionListCreateView


urlpatterns = [
    path("categories", CategoryListCreateView.as_view(), name="categories"),
    path("categories/<uuid:pk>", CategoryDetailView.as_view(), name="category-detail"),
    path("transactions", TransactionListCreateView.as_view(), name="transactions"),
    path("transactions/<uuid:pk>", TransactionDetailView.as_view(), name="transaction-detail"),
    path("summary/month", MonthSummaryView.as_view(), name="summary-month"),
]
