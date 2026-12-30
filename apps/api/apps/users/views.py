from django.conf import settings
from django.middleware.csrf import get_token
from django.utils.translation import gettext_lazy as _
from drf_spectacular.utils import OpenApiExample, extend_schema
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .cookies import clear_auth_cookies, set_auth_cookies
from .serializers import MeSerializer, MeUpdateSerializer, RegisterSerializer


class RegisterView(generics.CreateAPIView):
    # An old session cookie in the browser must not get in the way.
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        access = str(refresh.access_token)
        data = {
            "user": MeSerializer(user).data,
            "access": access,
            "refresh": str(refresh),
        }
        response = Response(data, status=status.HTTP_201_CREATED)
        set_auth_cookies(response, access=access, refresh=str(refresh))
        return response


class CookieTokenObtainPairView(TokenObtainPairView):
    """Same login endpoint, also setting the web-facing cookies."""

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == status.HTTP_200_OK:
            set_auth_cookies(
                response,
                access=response.data["access"],
                refresh=response.data["refresh"],
            )
        return response


class CookieTokenRefreshView(TokenRefreshView):
    """Same refresh endpoint, reading/writing the cookie for web.

    Native sends the refresh token in the body as before. The web app
    cannot read its HttpOnly refresh cookie to put it in the body, so
    this falls back to that cookie when the body omits it. This is not
    behind CSRF protection: a cross-site request that rides on the
    cookie can only silently refresh the legitimate user's own session -
    the new access token is written to another HttpOnly cookie the
    attacker's page cannot read, so there is nothing to steal.
    """

    def post(self, request, *args, **kwargs):
        refresh_token = request.data.get("refresh") or request.COOKIES.get(
            settings.AUTH_COOKIE_REFRESH
        )
        if not refresh_token:
            return Response(
                {"detail": _("Refresh token ausente.")},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        serializer = self.get_serializer(data={"refresh": refresh_token})
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError as exc:
            raise InvalidToken(exc.args[0]) from exc

        response = Response(serializer.validated_data, status=status.HTTP_200_OK)
        set_auth_cookies(response, access=serializer.validated_data["access"])
        return response


class LogoutView(APIView):
    """Clears the web auth cookies; blacklisting is not configured, so a
    native client that still has the tokens in SecureStore is unaffected
    (same as today - logout there is purely local)."""

    permission_classes = [AllowAny]

    def post(self, request):
        response = Response(status=status.HTTP_204_NO_CONTENT)
        clear_auth_cookies(response)
        return response


class CsrfTokenView(APIView):
    """The web app calls this once on startup to get a CSRF token to echo
    back as X-CSRFToken on every mutating request authenticated via the
    cookie (see CookieJWTAuthentication)."""

    # An expired session cookie would otherwise answer 401 here, leaving the
    # app without the token and every later change refused.
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        responses=MeSerializer,
        description="Retorna o perfil do usuario autenticado.",
    )
    def get(self, request):
        return Response(MeSerializer(request.user).data)

    @extend_schema(
        request=MeUpdateSerializer,
        responses=MeSerializer,
        description="Atualiza dados do perfil do usuario autenticado.",
        examples=[
            OpenApiExample(
                "Atualizacao de perfil",
                value={
                    "full_name": "Joana Lima",
                    "nickname": "Jo",
                    "phone_number": "+5511999999999",
                    "country": "Brasil",
                    "bio": "Organizando minhas financas com calma.",
                    "avatar_url": "https://example.com/avatar.png",
                    "birth_date": "1995-04-21",
                    "timezone": "America/Bahia",
                },
                request_only=True,
            )
        ],
    )
    def patch(self, request):
        serializer = MeUpdateSerializer(
            instance=request.user, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(MeSerializer(user).data)
