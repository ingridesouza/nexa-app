from datetime import datetime

from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils.translation import gettext_lazy as _
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .categorize import set_category
from .insights import get_insights
from .models import Account, Budget, Category, CategoryKind, Transaction
from .serializers import (
    AccountCreateUpdateSerializer,
    AccountSerializer,
    BudgetSerializer,
    BudgetUpsertSerializer,
    CategoryCreateSerializer,
    CategorySerializer,
    CategoryUpdateSerializer,
    TransactionCategorySerializer,
    TransactionCreateUpdateSerializer,
    TransactionSerializer,
)
from .services import (
    InvalidCategory,
    InvalidMonth,
    create_account,
    create_category,
    create_transaction,
    find_repeat,
    get_budget_progress,
    get_month_summary,
    list_accounts,
    list_budgets,
    list_categories,
    list_transactions,
    month_bounds,
    normalize_month,
    repeat_notice,
    upsert_budget,
)

KIND_VALUES = set(CategoryKind.values)


def parse_date_param(value: str | None, field: str):
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError as exc:
        raise ValidationError({field: _("Data invalida. Use AAAA-MM-DD.")}) from exc


def parse_kind_param(value: str | None):
    if not value:
        return None
    if value not in KIND_VALUES:
        raise ValidationError({"kind": _("Tipo invalido. Use INCOME ou EXPENSE.")})
    return value


def parse_month_param(value: str | None):
    try:
        return normalize_month(value)
    except InvalidMonth as exc:
        raise ValidationError({"month": _("Mes invalido. Use AAAA-MM.")}) from exc


class AccountListCreateView(APIView):
    def get(self, request):
        accounts = list_accounts(request.user)
        return Response(AccountSerializer(accounts, many=True).data)

    def post(self, request):
        serializer = AccountCreateUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        account = create_account(request.user, serializer.validated_data)
        return Response(AccountSerializer(account).data, status=status.HTTP_201_CREATED)


class AccountDetailView(generics.RetrieveUpdateDestroyAPIView):
    def get_queryset(self):
        return Account.objects.filter(user=self.request.user)

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return AccountCreateUpdateSerializer
        return AccountSerializer

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(AccountSerializer(serializer.instance).data)


class CategoryListCreateView(APIView):
    def get(self, request):
        kind = parse_kind_param(request.query_params.get("kind"))
        categories = list_categories(request.user, kind=kind)
        return Response(CategorySerializer(categories, many=True).data)

    def post(self, request):
        serializer = CategoryCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        category = create_category(request.user, serializer.validated_data)
        return Response(
            CategorySerializer(category).data, status=status.HTTP_201_CREATED
        )


class CategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    def get_queryset(self):
        return Category.objects.filter(
            Q(user=self.request.user) | Q(user__isnull=True, is_default=True)
        )

    def get_object(self):
        return get_object_or_404(self.get_queryset(), id=self.kwargs["pk"])

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return CategoryUpdateSerializer
        return CategorySerializer

    def perform_update(self, serializer):
        category = serializer.instance
        if category and (category.is_default or category.user_id is None):
            raise ValidationError(
                {"detail": _("Essa categoria nao pode ser alterada.")}
            )
        serializer.save()

    def perform_destroy(self, instance):
        if instance.is_default or instance.user_id is None:
            raise ValidationError(
                {"detail": _("Essa categoria nao pode ser removida.")}
            )
        instance.delete()

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(CategorySerializer(serializer.instance).data)


class TransactionListCreateView(APIView):
    def get(self, request):
        kind = parse_kind_param(request.query_params.get("kind"))
        start = parse_date_param(request.query_params.get("start"), "start")
        end = parse_date_param(request.query_params.get("end"), "end")
        month = request.query_params.get("month")
        # "all" is for the list grouped by month.
        everything = month == "all"
        if month and not everything:
            start, end = month_bounds(parse_month_param(month))
        transactions = list_transactions(
            request.user, start=start, end=end, kind=kind, everything=everything
        )
        return Response(TransactionSerializer(transactions, many=True).data)

    def post(self, request):
        serializer = TransactionCreateUpdateSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        data = dict(serializer.validated_data)
        if not data.pop("confirm_duplicate", False):
            existing = find_repeat(request.user, data)
            if existing:
                return Response(
                    {"code": "possible_duplicate", "detail": repeat_notice(existing)},
                    status=status.HTTP_409_CONFLICT,
                )
        try:
            transaction = create_transaction(request.user, data)
        except InvalidCategory as exc:
            raise ValidationError(
                {"category": _("Categoria invalida para este usuario.")}
            ) from exc
        return Response(
            TransactionSerializer(transaction).data, status=status.HTTP_201_CREATED
        )


class TransactionDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TransactionSerializer

    def get_queryset(self):
        return Transaction.objects.filter(user=self.request.user)

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return TransactionCreateUpdateSerializer
        return TransactionSerializer

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(
            instance, data=request.data, partial=partial, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        serializer.validated_data.pop("confirm_duplicate", None)
        serializer.save()
        return Response(TransactionSerializer(instance).data)


class MonthSummaryView(APIView):
    def get(self, request):
        start = parse_date_param(request.query_params.get("start"), "start")
        end = parse_date_param(request.query_params.get("end"), "end")
        summary = get_month_summary(request.user, start=start, end=end)
        return Response(summary)


class InsightsView(APIView):
    def get(self, request):
        month = request.query_params.get("month")
        return Response(
            get_insights(request.user, parse_month_param(month) if month else None)
        )


class TransactionCategoryView(APIView):
    def post(self, request, pk):
        transaction = get_object_or_404(Transaction, pk=pk, user=request.user)
        serializer = TransactionCategorySerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        category = serializer.validated_data["category"]
        if category.kind != transaction.kind:
            raise ValidationError(
                {"category": _("Categoria de outro tipo de movimentacao.")}
            )
        updated = set_category(
            request.user,
            transaction,
            category,
            serializer.validated_data["apply_to_similar"],
        )
        return Response({"updated": updated})


class BudgetListCreateView(APIView):
    def get(self, request):
        month = parse_month_param(request.query_params.get("month"))
        budgets = list_budgets(request.user, month)
        return Response(BudgetSerializer(budgets, many=True).data)

    def post(self, request):
        serializer = BudgetUpsertSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        month = parse_month_param(serializer.validated_data.get("month"))
        category_id = serializer.validated_data.get("category_id")
        category = None
        if category_id is not None:
            category = Category.objects.filter(
                Q(user=request.user) | Q(user__isnull=True, is_default=True),
                id=category_id,
            ).first()
            if not category:
                raise ValidationError({"category_id": _("Categoria nao encontrada.")})
        budget = upsert_budget(
            request.user, category, month, serializer.validated_data["limit_amount"]
        )
        return Response(BudgetSerializer(budget).data, status=status.HTTP_201_CREATED)


class BudgetDetailView(generics.DestroyAPIView):
    queryset = Budget.objects.all()

    def get_queryset(self):
        return Budget.objects.filter(user=self.request.user)


class BudgetProgressView(APIView):
    def get(self, request):
        month = parse_month_param(request.query_params.get("month"))
        payload = get_budget_progress(request.user, month)
        return Response(payload)
