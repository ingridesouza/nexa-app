from decimal import Decimal

from django.db.models import Q, Sum
from django.utils.translation import gettext_lazy as _
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.finance.models import Budget, Category, CategoryKind, Transaction
from apps.finance.services import InvalidMonth, month_bounds, normalize_month

from .serializers import DecisionCheckSerializer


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

        start, end = month_bounds(month)
        amount = serializer.validated_data["amount"]

        base_expenses = Transaction.objects.filter(
            user=request.user,
            kind=CategoryKind.EXPENSE,
            occurred_at__date__gte=start,
            occurred_at__date__lte=end,
        )

        spent_month = base_expenses.aggregate(total=Sum("amount"))["total"] or Decimal(
            "0.00"
        )

        budget_category = None
        spent_category = None
        if category:
            spent_category = base_expenses.filter(category=category).aggregate(
                total=Sum("amount")
            )["total"] or Decimal("0.00")
            budget_category = Budget.objects.filter(
                user=request.user, category=category, month=month
            ).first()

        budget_general = Budget.objects.filter(
            user=request.user, category__isnull=True, month=month
        ).first()

        can_spend = True
        used_spent = None
        used_limit = None

        if budget_category and spent_category is not None:
            used_spent = spent_category
            used_limit = budget_category.limit_amount
            if spent_category + amount > budget_category.limit_amount:
                can_spend = False
        elif budget_general:
            used_spent = spent_month
            used_limit = budget_general.limit_amount
            if spent_month + amount > budget_general.limit_amount:
                can_spend = False

        if can_spend:
            title = _("Pode gastar.")
            message = _("Isso nao deve atrapalhar seu mes.")
        else:
            title = _("Melhor esperar um pouco.")
            message = _("Se gastar agora, pode faltar depois.")

        payload = {
            "can_spend": can_spend,
            "title": title,
            "message": message,
        }

        if used_limit is not None and used_spent is not None:
            payload["details"] = {
                "spent": f"{used_spent:.2f}",
                "limit": f"{used_limit:.2f}",
                "after": f"{(used_spent + amount):.2f}",
            }

        return Response(payload)
