from django.db import migrations

# Category names are shown to the user, so they need their accents.
NAMES = {
    "Alimentacao": "Alimentação",
    "Saude": "Saúde",
    "Educacao": "Educação",
    "Salario": "Salário",
}


def rename(apps, names):
    Category = apps.get_model("finance", "Category")
    for old, new in names.items():
        Category.objects.filter(is_default=True, name=old).update(name=new)


def add_accents(apps, schema_editor):
    rename(apps, NAMES)


def remove_accents(apps, schema_editor):
    rename(apps, {new: old for old, new in NAMES.items()})


class Migration(migrations.Migration):
    dependencies = [("finance", "0005_account_external_ref")]

    operations = [migrations.RunPython(add_accents, remove_accents)]
