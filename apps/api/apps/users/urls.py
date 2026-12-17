from django.urls import path

from .views import (
    CookieTokenObtainPairView,
    CookieTokenRefreshView,
    CsrfTokenView,
    LogoutView,
    MeView,
    RegisterView,
)

urlpatterns = [
    path("auth/register", RegisterView.as_view(), name="register"),
    path("auth/login", CookieTokenObtainPairView.as_view(), name="login"),
    path("auth/refresh", CookieTokenRefreshView.as_view(), name="refresh"),
    path("auth/logout", LogoutView.as_view(), name="logout"),
    path("auth/csrf", CsrfTokenView.as_view(), name="csrf"),
    path("me", MeView.as_view(), name="me"),
]
