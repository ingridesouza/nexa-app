from datetime import date, datetime, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.assistant import proposals
from apps.assistant.errors import ToolError
from apps.finance.models import (
    Account,
    AccountType,
    Category,
    CategoryKind,
    Transaction,
    TransactionNature,
)
from apps.users.models import User
from apps.wealth import services
from apps.wealth.models import BalanceRecord, Investment, InvestmentMove, MoveKind

pytestmark = pytest.mark.django_db


@pytest.fixture
def user():
    return User.objects.create_user(email="guarda@nexa.com", password="12345678")


def client_for(user) -> APIClient:
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def kept(user, balance="1000.00", name="Emergência", bank="Banco Sol", reserve=True):
    return Investment.objects.create(
        user=user,
        name=name,
        institution=bank,
        type="PIGGY",
        is_reserve=reserve,
        balance=Decimal(balance),
    )


def account(user, bank="Banco Sol", kind=AccountType.CHECKING, ending="1111"):
    return Account.objects.create(
        user=user, name=bank, institution=bank, type=kind, external_ref=ending
    )


def movement(user, amount, months_ago=1, **extra):
    first = timezone.localdate().replace(day=1)
    day = first
    for _ in range(months_ago):
        day = (day - timedelta(days=1)).replace(day=1)
    return Transaction.objects.create(
        user=user,
        kind=extra.pop("kind", CategoryKind.EXPENSE),
        amount=Decimal(amount),
        occurred_at=timezone.make_aware(datetime.combine(day, datetime.min.time())),
        **extra,
    )


def health():
    return Category.objects.get_or_create(
        name="Saúde",
        kind=CategoryKind.EXPENSE,
        user=None,
        defaults={"is_default": True},
    )[0]


def test_requires_login():
    assert APIClient().get("/api/v1/wealth").status_code == 401


def test_reserve_target_comes_from_what_a_month_costs(user):
    movement(user, "1000.00", months_ago=1)
    movement(user, "2000.00", months_ago=2)
    # Saving money is not a cost of living.
    movement(user, "900.00", months_ago=1, nature=TransactionNature.TRANSFER)
    kept(user, "4500.00")
    kept(user, "800.00", name="Viagem", reserve=False)

    reserve = client_for(user).get("/api/v1/wealth").data["reserve"]

    assert reserve["target"] == "9000.00"  # 6 months of 1500
    assert reserve["saved"] == "4500.00"
    assert reserve["missing"] == "4500.00"
    assert reserve["percent"] == 50
    assert reserve["covers_months"] == "3.0"
    assert reserve["reached"] is False


def test_a_chosen_value_wins_and_months_bring_back_the_calculation(user):
    movement(user, "1000.00")
    kept(user, "3000.00")
    client = client_for(user)

    chosen = client.put("/api/v1/wealth/reserve-goal", {"amount": "50000"})
    assert chosen.data["reserve"]["target"] == "50000.00"
    reached = client.put("/api/v1/wealth/reserve-goal", {"amount": "40000"})
    assert reached.data["reserve"]["missing"] == "37000.00"
    # Nothing is above twelve months once a bigger value of one's own is met.
    investment = Investment.objects.get(user=user)
    services.update_investment(investment, {"balance": Decimal("60000.00")})
    done = client.get("/api/v1/wealth").data["reserve"]
    assert done["reached"] is True and done["missing"] == "0.00"

    by_months = client.put("/api/v1/wealth/reserve-goal", {"months": 12})
    assert by_months.data["reserve"]["target"] == "12000.00"
    assert client.put("/api/v1/wealth/reserve-goal", {}).status_code == 400


def test_without_any_spending_the_target_is_unknown(user):
    reserve = client_for(user).get("/api/v1/wealth").data["reserve"]

    assert reserve["target"] is None
    assert reserve["reached"] is False


def test_a_withdrawal_lowers_the_balance_and_keeps_what_it_was_for(user):
    investment = kept(user, "1000.00")
    client = client_for(user)

    response = client.post(
        f"/api/v1/wealth/investments/{investment.id}/moves",
        {"kind": "WITHDRAWAL", "amount": "300.00", "category": str(health().id)},
        format="json",
    )

    assert response.status_code == 201
    reserve = response.data["reserve"]
    assert reserve["saved"] == "700.00"
    assert reserve["withdrawn_12m"] == "300.00"
    assert reserve["withdrawals_by_category"] == [
        {"name": "Saúde", "total": "300.00", "count": 1}
    ]

    move = InvestmentMove.objects.get()
    undone = client.delete(f"/api/v1/wealth/moves/{move.id}")
    assert undone.data["reserve"]["saved"] == "1000.00"


def test_cannot_take_out_more_than_is_there(user):
    investment = kept(user, "100.00")

    response = client_for(user).post(
        f"/api/v1/wealth/investments/{investment.id}/moves",
        {"kind": "WITHDRAWAL", "amount": "200.00"},
        format="json",
    )

    assert response.status_code == 400
    assert "R$ 100,00" in str(response.data)
    assert not InvestmentMove.objects.exists()


@pytest.mark.parametrize(
    "data",
    [
        {"kind": "DEPOSIT", "amount": "0"},
        {"kind": "DEPOSIT", "amount": "-5"},
        {"kind": "OTHER", "amount": "10"},
        {"kind": "DEPOSIT", "amount": "10", "date": "2999-01-01"},
    ],
)
def test_bad_moves_are_refused(user, data):
    investment = kept(user)

    response = client_for(user).post(
        f"/api/v1/wealth/investments/{investment.id}/moves", data, format="json"
    )

    assert response.status_code == 400


def test_statement_lines_wait_to_be_told_where_they_went(user):
    investment = kept(user, "1000.00")
    bank = account(user)
    line = Transaction.objects.create(
        user=user,
        account=bank,
        kind=CategoryKind.INCOME,
        amount=Decimal("250.00"),
        nature=TransactionNature.TRANSFER,
        original_description="Resgate RDB",
        occurred_at=timezone.now(),
    )
    client = client_for(user)
    assert client.get("/api/v1/wealth").data["pending_lines"][0]["kind"] == (
        "WITHDRAWAL"
    )

    url = f"/api/v1/wealth/lines/{line.id}"
    body = {"investment": str(investment.id), "category": str(health().id)}
    response = client.post(url, body, format="json")

    assert response.status_code == 201
    assert response.data["pending_count"] == 0
    assert response.data["reserve"]["saved"] == "750.00"
    assert client.post(url, body, format="json").status_code == 400


def test_a_line_older_than_the_balance_given_is_only_history(user):
    investment = kept(user, "1000.00")

    services.register_move(
        user,
        investment,
        MoveKind.DEPOSIT,
        Decimal("500.00"),
        timezone.localdate() - timedelta(days=40),
    )

    investment.refresh_from_db()
    assert investment.balance == Decimal("1000.00")


def test_a_bank_shows_its_account_cards_investments_and_movements(user):
    checking = account(user)
    card = account(user, bank="banco  sol", kind=AccountType.CREDIT_CARD, ending="2222")
    other = account(user, bank="Banco Lua", ending="3333")
    movement(user, "40.00", account=checking, note="Padaria")
    movement(user, "60.00", account=card, note="Livraria")
    movement(user, "99.00", account=other, note="Outra")
    kept(user, "1500.00")

    response = client_for(user).get("/api/v1/wealth/bank", {"name": "BANCO SOL"})

    assert response.status_code == 200
    assert [a["type"] for a in response.data["accounts"]] == [
        "CHECKING",
        "CREDIT_CARD",
    ]
    assert [a["spent"] for a in response.data["accounts"]] == ["40.00", "60.00"]
    assert sorted(m["title"] for m in response.data["movements"]) == [
        "Livraria",
        "Padaria",
    ]
    assert response.data["invested"] == "1500.00"


def test_one_person_cannot_reach_anothers_money(user):
    other = User.objects.create_user(email="outra@nexa.com", password="12345678")
    investment = kept(other)
    account(other, bank="Banco Secreto")
    line = movement(other, "10.00", original_description="Resgate RDB")
    client = client_for(user)

    assert client.get("/api/v1/wealth").data["investments"] == []
    assert (
        client.get("/api/v1/wealth/bank", {"name": "Banco Secreto"}).status_code == 404
    )
    url = f"/api/v1/wealth/investments/{investment.id}"
    assert client.patch(url, {"balance": "0"}, format="json").status_code == 404
    assert client.delete(url).status_code == 404
    assert (
        client.post(
            f"{url}/moves", {"kind": "DEPOSIT", "amount": "1"}, format="json"
        ).status_code
        == 404
    )
    body = {"investment": str(investment.id)}
    assert client.post(f"/api/v1/wealth/lines/{line.id}", body).status_code == 404


def test_nilo_only_changes_after_the_card_is_allowed(user):
    draft = proposals.draft(
        user,
        "propose_investment",
        {
            "name": "Emergência",
            "bank": "Banco Sol",
            "type": "PIGGY",
            "balance": "800",
            "is_reserve": True,
            "access": "NOW",
        },
    )
    assert not Investment.objects.exists()
    proposals.apply(user, draft.kind, draft.payload)

    move = proposals.draft(
        user,
        "propose_investment_move",
        {
            "investment": "emergencia",
            "bank": None,
            "kind": "WITHDRAWAL",
            "amount": "300",
            "date": date.today().isoformat(),
            "category": "Saúde",
        },
    )
    assert "Usado em: Saúde" in move.lines
    proposals.apply(user, move.kind, move.payload)

    investment = Investment.objects.get()
    assert investment.balance == Decimal("500.00")
    assert InvestmentMove.objects.get().category.name == "Saúde"


def test_nilo_cannot_move_money_that_was_never_registered(user):
    with pytest.raises(ToolError):
        proposals.draft(
            user,
            "propose_investment_move",
            {
                "investment": "Nada",
                "bank": None,
                "kind": "DEPOSIT",
                "amount": "1",
                "date": date.today().isoformat(),
                "category": None,
            },
        )


def test_a_new_balance_is_a_gain_unless_it_is_a_correction(user):
    client = client_for(user)
    created = client.post(
        "/api/v1/wealth/investments",
        {"name": "CDB", "institution": "Banco Sol", "type": "FIXED", "balance": "1000"},
        format="json",
    )
    url = f"/api/v1/wealth/investments/{created.data['investments'][0]['id']}"

    gained = client.patch(url, {"balance": "1012.50"}, format="json")
    assert gained.data["earned_12m"] == "12.50"

    fixed = client.patch(url, {"balance": "900", "correction": True}, format="json")
    assert fixed.data["earned_12m"] == "0.00"
    assert client.get(url).data["evolution"][-1]["total"] == "900.00"


def test_history_keeps_earlier_days(user):
    investment = kept(user, "1000.00")
    yesterday = timezone.localdate() - timedelta(days=1)
    BalanceRecord.objects.create(
        investment=investment,
        day=yesterday,
        balance=Decimal("800.00"),
        informed_at=timezone.now() - timedelta(days=1),
    )

    points = client_for(user).get("/api/v1/wealth").data["evolution"]

    assert [p["total"] for p in points] == ["800.00", "1000.00"]


def test_the_plan_says_how_much_a_month_and_when(user):
    user.monthly_income = Decimal("2000.00")
    user.save()
    movement(user, "1000.00")
    investment = kept(user, "0.00")
    services.register_move(
        user, investment, MoveKind.DEPOSIT, Decimal("1500.00"), timezone.localdate()
    )

    plan = client_for(user).get("/api/v1/wealth").data["reserve"]["plan"]

    assert plan["options"][0] == {"months": 6, "monthly": "750.00"}
    assert plan["pace"]["monthly"] == "500.00"
    assert plan["pace"]["months"] == 9
    assert plan["spare"]["months"] == 5


def test_money_not_available_at_once_is_pointed_out(user):
    client = client_for(user)
    investment = kept(user, "700.00")
    reserve = client.get("/api/v1/wealth").data["reserve"]
    assert reserve["unknown_access"] == 1

    url = f"/api/v1/wealth/investments/{investment.id}"
    reserve = client.patch(url, {"access": "LOCKED"}, format="json").data["reserve"]

    assert reserve["not_at_once"] == "700.00"
    assert reserve["unknown_access"] == 0


def test_a_goal_of_its_own_says_what_is_needed_each_month(user):
    investment = kept(user, "400.00", name="Viagem", reserve=False)
    url = f"/api/v1/wealth/investments/{investment.id}"
    client = client_for(user)
    next_year = timezone.localdate().replace(year=timezone.localdate().year + 1, day=1)

    client.patch(
        url, {"goal_amount": "1600", "goal_on": next_year.isoformat()}, format="json"
    )
    goal = client.get(url).data["goal"]

    assert goal["percent"] == 25
    assert goal["missing"] == "1200.00"
    assert goal["monthly"] == "100.00"
    past = client.patch(url, {"goal_on": "2000-01-01"}, format="json")
    assert past.status_code == 400


def test_the_next_line_suggests_where_the_last_one_went(user):
    investment = kept(user, "1000.00")
    kept(user, "50.00", name="Outra", reserve=False)
    bank = account(user)

    def line():
        return Transaction.objects.create(
            user=user,
            account=bank,
            kind=CategoryKind.EXPENSE,
            amount=Decimal("100.00"),
            nature=TransactionNature.TRANSFER,
            original_description="Aplicação RDB",
            occurred_at=timezone.now(),
        )

    client = client_for(user)
    first = line()
    answered = client.post(
        f"/api/v1/wealth/lines/{first.id}",
        {"investment": str(investment.id)},
        format="json",
    )
    assert answered.data["applied"] is True

    line()
    pending = client.get("/api/v1/wealth").data["pending_lines"]
    assert pending[0]["suggested"] == str(investment.id)


def test_a_reached_reserve_goal_gives_way_to_the_next_size(user):
    services.set_reserve_goal(user, 3, None)
    movement(user, "1000.00")
    investment = kept(user, balance="3500.00")

    status = services.reserve_status(user, [investment])

    assert status["advanced"] and not status["reached"]
    assert status["achieved"] == [{"months": 3, "amount": "3000.00"}]
    assert status["active_months"] == 6
    assert status["target"] == "6000.00" and status["missing"] == "2500.00"


def test_a_replaced_goal_that_was_reached_is_remembered(user):
    investment = kept(user, balance="500.00", reserve=False)
    services.update_investment(investment, {"goal_amount": Decimal("500.00")})
    first = services.investment_data(investment)["goal"]

    services.update_investment(investment, {"goal_amount": Decimal("800.00")})
    second = services.investment_data(investment)["goal"]

    assert first["reached"] and first["next"] == ["800.00", "1000.00"]
    assert second["previous"] == "500.00" and not second["reached"]
