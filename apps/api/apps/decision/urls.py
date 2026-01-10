from django.urls import path

from .views import DecisionCheckView


urlpatterns = [
    path("decision/check", DecisionCheckView.as_view(), name="decision-check"),
]
