from django.urls import path

from .views import (
    BudgetDetailView,
    BudgetListCreateView,
    BudgetProgressView,
    CategoryDetailView,
    CategoryListCreateView,
    MonthSummaryView,
    TransactionDetailView,
    TransactionListCreateView,
)

urlpatterns = [
    path("categories", CategoryListCreateView.as_view(), name="categories"),
    path("categories/<uuid:pk>", CategoryDetailView.as_view(), name="category-detail"),
    path("transactions", TransactionListCreateView.as_view(), name="transactions"),
    path(
        "transactions/<uuid:pk>",
        TransactionDetailView.as_view(),
        name="transaction-detail",
    ),
    path("summary/month", MonthSummaryView.as_view(), name="summary-month"),
    path("budgets", BudgetListCreateView.as_view(), name="budgets"),
    path("budgets/<uuid:pk>", BudgetDetailView.as_view(), name="budget-detail"),
    path("budgets/progress", BudgetProgressView.as_view(), name="budgets-progress"),
]
