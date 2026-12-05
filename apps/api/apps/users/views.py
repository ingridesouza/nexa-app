from drf_spectacular.utils import OpenApiExample, extend_schema
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import (
    MeSerializer,
    MeUpdateSerializer,
    RegisterSerializer,
    UserSerializer,
)


class RegisterView(generics.CreateAPIView):
    permission_classes = [AllowAny]
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        data = {
            "user": UserSerializer(user).data,
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        }
        return Response(data, status=status.HTTP_201_CREATED)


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
