from datetime import date
from decimal import Decimal


def brl(value: Decimal) -> str:
    text = f"{abs(value):,.2f}".replace(",", "_").replace(".", ",").replace("_", ".")
    return f"{'-' if value < 0 else ''}R$ {text}"


def br_date(value: date) -> str:
    return value.strftime("%d/%m/%Y")
