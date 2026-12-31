from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.finance.models import Transaction
from apps.finance.views import parse_month_param

from . import services
from .banks import bank_detail
from .models import Investment, InvestmentMove
from .overview import get_overview, investment_detail
from .serializers import (
    InvestmentSerializer,
    LineSerializer,
    MoveSerializer,
    ReserveGoalSerializer,
)


def _month(request):
    month = request.query_params.get("month")
    return parse_month_param(month) if month else None


def _overview(request, code=status.HTTP_200_OK, **extra):
    """Every change answers with the new totals, so the screen never guesses."""
    return Response({**get_overview(request.user), **extra}, status=code)


class OverviewView(APIView):
    def get(self, request):
        return Response(get_overview(request.user, _month(request)))


class BankView(APIView):
    def get(self, request):
        detail = bank_detail(
            request.user, request.query_params.get("name", ""), _month(request)
        )
        if detail is None:
            raise NotFound("Banco não encontrado.")
        return Response(detail)


class InvestmentListView(APIView):
    def post(self, request):
        serializer = InvestmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = dict(serializer.validated_data)
        data.pop("correction", None)
        services.create_investment(request.user, data)
        return _overview(request, status.HTTP_201_CREATED)


class InvestmentDetailView(APIView):
    def _get(self, request, pk):
        return get_object_or_404(Investment, pk=pk, user=request.user)

    def get(self, request, pk):
        return Response(investment_detail(self._get(request, pk)))

    def patch(self, request, pk):
        investment = self._get(request, pk)
        serializer = InvestmentSerializer(investment, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        data = dict(serializer.validated_data)
        correction = data.pop("correction", False)
        services.update_investment(investment, data, correction)
        return _overview(request)

    def delete(self, request, pk):
        self._get(request, pk).delete()
        return _overview(request)


class MoveListView(APIView):
    def post(self, request, pk):
        investment = get_object_or_404(Investment, pk=pk, user=request.user)
        serializer = MoveSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            move = services.register_move(
                request.user,
                investment,
                data["kind"],
                data["amount"],
                data.get("date") or timezone.localdate(),
                data.get("category"),
                data.get("note", ""),
            )
        except services.NotEnoughSaved as exc:
            value = f"{exc.available:.2f}".replace(".", ",")
            raise ValidationError(
                {"amount": f"Você tem R$ {value} guardados aqui."}
            ) from exc
        # False when the balance given already included this day.
        return _overview(request, status.HTTP_201_CREATED, applied=bool(move.effect))


class MoveDetailView(APIView):
    def delete(self, request, pk):
        move = get_object_or_404(InvestmentMove, pk=pk, user=request.user)
        services.delete_move(move)
        return _overview(request)


class LineView(APIView):
    def post(self, request, pk):
        line = get_object_or_404(
            Transaction.objects.select_related("account"), pk=pk, user=request.user
        )
        serializer = LineSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        try:
            move = services.explain_line(
                request.user,
                line,
                serializer.validated_data["investment"],
                serializer.validated_data.get("category"),
            )
        except services.NotAnInvestmentLine as exc:
            raise ValidationError(
                {"detail": "Essa movimentação não é uma aplicação ou resgate."}
            ) from exc
        except services.AlreadyExplained as exc:
            raise ValidationError(
                {"detail": "Essa movimentação já foi informada."}
            ) from exc
        return _overview(request, status.HTTP_201_CREATED, applied=bool(move.effect))


class ReserveGoalView(APIView):
    def put(self, request):
        serializer = ReserveGoalSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.set_reserve_goal(
            request.user,
            serializer.validated_data.get("months"),
            serializer.validated_data.get("amount"),
        )
        return _overview(request)
