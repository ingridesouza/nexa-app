from django.shortcuts import get_object_or_404
from django.utils.translation import gettext_lazy as _
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView

from apps.core import ai
from apps.finance.models import Transaction

from .models import Import
from .readers.base import ReaderError
from .readers.statement import accepted_formats
from .serializers import (
    ImportCreateSerializer,
    ImportSerializer,
    ImportTransactionSerializer,
)
from .services import DuplicateImport, create_import, import_statement


class StatementUploadThrottle(UserRateThrottle):
    """Each upload may cost an AI call, so one account cannot send endlessly."""

    scope = "statement_upload"
    rate = "30/hour"


class ImportFormatsView(APIView):
    def get(self, request):
        return Response(accepted_formats(ai.allowed_provider(request.user)))


class ImportListCreateView(APIView):
    parser_classes = [MultiPartParser, FormParser]

    def get_throttles(self):
        return [StatementUploadThrottle()] if self.request.method == "POST" else []

    def get(self, request):
        imports = Import.objects.filter(user=request.user).order_by("-created_at")
        return Response(ImportSerializer(imports, many=True).data)

    def post(self, request):
        serializer = ImportCreateSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)

        uploaded_file = serializer.validated_data["file"]
        try:
            raw = uploaded_file.read()
            if serializer.account is None:
                import_batch = import_statement(request.user, raw, uploaded_file.name)
            else:
                import_batch = create_import(
                    request.user,
                    serializer.account,
                    serializer.validated_data["source_type"],
                    raw,
                )
        except DuplicateImport as exc:
            raise ValidationError(
                {"file": [_("Esse arquivo já foi importado.")]}
            ) from exc
        except ReaderError as exc:
            raise ValidationError({"file": [str(exc)]}) from exc

        return Response(
            ImportSerializer(import_batch).data, status=status.HTTP_201_CREATED
        )


class ImportDetailView(generics.RetrieveAPIView):
    serializer_class = ImportSerializer

    def get_queryset(self):
        return Import.objects.filter(user=self.request.user)


class ImportTransactionsView(APIView):
    def get(self, request, pk):
        import_batch = get_object_or_404(
            Import.objects.filter(user=request.user), id=pk
        )
        transactions = Transaction.objects.filter(import_batch=import_batch).order_by(
            "occurred_at"
        )
        return Response(ImportTransactionSerializer(transactions, many=True).data)
