from datetime import datetime, time, timezone
from zoneinfo import ZoneInfo

from django.db import migrations

LOCAL = ZoneInfo("America/Sao_Paulo")


def to_local_midnight(apps, schema_editor):
    """Movements that only had a date were saved as midnight UTC, which in
    Brazil is the evening before. They keep their date.
    """
    Transaction = apps.get_model("finance", "Transaction")
    for row in Transaction.objects.all().iterator():
        moment = row.occurred_at.astimezone(timezone.utc)
        if moment.time() == time.min:
            row.occurred_at = datetime.combine(moment.date(), time.min, tzinfo=LOCAL)
            row.save(update_fields=["occurred_at"])


def to_utc_midnight(apps, schema_editor):
    Transaction = apps.get_model("finance", "Transaction")
    for row in Transaction.objects.all().iterator():
        moment = row.occurred_at.astimezone(LOCAL)
        if moment.time() == time.min:
            row.occurred_at = datetime.combine(
                moment.date(), time.min, tzinfo=timezone.utc
            )
            row.save(update_fields=["occurred_at"])


class Migration(migrations.Migration):
    dependencies = [("finance", "0006_accent_default_categories")]

    operations = [migrations.RunPython(to_local_midnight, to_utc_midnight)]
