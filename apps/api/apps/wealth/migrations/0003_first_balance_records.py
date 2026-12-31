"""Starts the history of what was already registered with its current balance."""

from django.db import migrations


def start_history(apps, schema_editor):
    Investment = apps.get_model("wealth", "Investment")
    BalanceRecord = apps.get_model("wealth", "BalanceRecord")
    for investment in Investment.objects.all():
        BalanceRecord.objects.get_or_create(
            investment=investment,
            day=investment.balance_on,
            defaults={
                "balance": investment.balance,
                "informed_at": investment.updated_at,
            },
        )


class Migration(migrations.Migration):
    dependencies = [("wealth", "0002_balance_history_access_goals")]

    operations = [migrations.RunPython(start_history, migrations.RunPython.noop)]
