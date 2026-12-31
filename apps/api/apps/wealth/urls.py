from django.urls import path

from . import views

urlpatterns = [
    path("wealth", views.OverviewView.as_view(), name="wealth"),
    path("wealth/bank", views.BankView.as_view(), name="wealth-bank"),
    path(
        "wealth/investments",
        views.InvestmentListView.as_view(),
        name="wealth-investments",
    ),
    path(
        "wealth/investments/<uuid:pk>",
        views.InvestmentDetailView.as_view(),
        name="wealth-investment",
    ),
    path(
        "wealth/investments/<uuid:pk>/moves",
        views.MoveListView.as_view(),
        name="wealth-moves",
    ),
    path("wealth/moves/<uuid:pk>", views.MoveDetailView.as_view(), name="wealth-move"),
    path("wealth/lines/<uuid:pk>", views.LineView.as_view(), name="wealth-line"),
    path(
        "wealth/reserve-goal",
        views.ReserveGoalView.as_view(),
        name="wealth-reserve-goal",
    ),
]
