from django.db.models import Q
from django.utils.translation import gettext_lazy as _
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.finance.models import Category
from apps.finance.services import InvalidMonth, normalize_month

from .serializers import DecisionCheckSerializer
from .services import check


class DecisionCheckView(APIView):
    def post(self, request):
        serializer = DecisionCheckSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            month = normalize_month(serializer.validated_data.get("month") or None)
        except InvalidMonth as exc:
            raise ValidationError({"month": _("Mes invalido. Use AAAA-MM.")}) from exc

        category = None
        category_id = serializer.validated_data.get("category_id")
        if category_id is not None:
            category = Category.objects.filter(
                Q(user=request.user) | Q(user__isnull=True, is_default=True),
                id=category_id,
            ).first()
            if not category:
                raise ValidationError({"category_id": _("Categoria nao encontrada.")})

        return Response(
            check(request.user, serializer.validated_data["amount"], month, category)
        )
