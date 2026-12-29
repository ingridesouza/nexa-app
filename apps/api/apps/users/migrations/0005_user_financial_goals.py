from django.db import migrations, models


def copy_single_goal_into_list(apps, schema_editor):
    User = apps.get_model("users", "User")
    for user in User.objects.exclude(financial_goal=""):
        user.financial_goals = [user.financial_goal]
        user.save(update_fields=["financial_goals"])


class Migration(migrations.Migration):
    dependencies = [("users", "0004_user_state_language")]

    operations = [
        migrations.AddField(
            model_name="user",
            name="financial_goals",
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.RunPython(copy_single_goal_into_list, migrations.RunPython.noop),
        migrations.RemoveField(model_name="user", name="financial_goal"),
    ]
