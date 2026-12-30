from django.urls import path

from .views import (
    AccountDetailView,
    AccountListCreateView,
    BudgetDetailView,
    BudgetListCreateView,
    BudgetProgressView,
    CategoryDetailView,
    CategoryListCreateView,
    InsightsView,
    MonthSummaryView,
    TransactionCategoryView,
    TransactionDetailView,
    TransactionListCreateView,
)

urlpatterns = [
    path("accounts", AccountListCreateView.as_view(), name="accounts"),
    path("accounts/<uuid:pk>", AccountDetailView.as_view(), name="account-detail"),
    path("categories", CategoryListCreateView.as_view(), name="categories"),
    path("categories/<uuid:pk>", CategoryDetailView.as_view(), name="category-detail"),
    path("transactions", TransactionListCreateView.as_view(), name="transactions"),
    path(
        "transactions/<uuid:pk>",
        TransactionDetailView.as_view(),
        name="transaction-detail",
    ),
    path(
        "transactions/<uuid:pk>/category",
        TransactionCategoryView.as_view(),
        name="transaction-category",
    ),
    path("summary/month", MonthSummaryView.as_view(), name="summary-month"),
    path("summary/insights", InsightsView.as_view(), name="summary-insights"),
    path("budgets", BudgetListCreateView.as_view(), name="budgets"),
    path("budgets/<uuid:pk>", BudgetDetailView.as_view(), name="budget-detail"),
    path("budgets/progress", BudgetProgressView.as_view(), name="budgets-progress"),
]
