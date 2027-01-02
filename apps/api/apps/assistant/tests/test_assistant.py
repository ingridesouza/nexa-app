"""The model is always faked here. All names and numbers are invented."""

import json
from datetime import date, datetime, timedelta
from decimal import Decimal

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework.test import APIClient

from apps.assistant import llm, validation
from apps.assistant.errors import ToolError
from apps.assistant.models import AgentRun, ChatItem, Conversation, ProposedAction
from apps.finance.models import Budget, Category, CategoryKind, Transaction
from apps.imports.models import Import
from apps.users.models import User

pytestmark = pytest.mark.django_db

CSV = b"date,description,amount\n2026-03-02,Mercado Exemplo,-50.00\n"


def _user(email="pessoa@nexa.com", consented=True) -> User:
    return User.objects.create_user(
        email=email,
        password="12345678",
        full_name="Maria Teste",
        assistant_consent_at=timezone.now() if consented else None,
        assistant_consent_provider="anthropic" if consented else "",
    )


def _client(user) -> APIClient:
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def _say(text: str) -> llm.Reply:
    return llm.Reply(content=[{"type": "text", "text": text}], stop_reason="end_turn")


def _call(name: str, data: dict, call_id="call_1") -> llm.Reply:
    block = {"type": "tool_use", "id": call_id, "name": name, "input": data}
    return llm.Reply(content=[block], stop_reason="tool_use")


@pytest.fixture
def model(monkeypatch, settings):
    """Turns the assistant on and scripts what the model answers."""
    settings.ANTHROPIC_API_KEY = "test-key"

    class Script:
        replies: list = []
        requests: list = []

    def complete(provider, messages, tools, system):
        Script.requests.append(json.loads(json.dumps(messages)))
        reply = Script.replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return reply

    Script.replies, Script.requests = [], []
    monkeypatch.setattr(llm, "complete", complete)
    return Script


def _send(client, text="", file=None):
    data = {"text": text}
    if file:
        data["files"] = file if isinstance(file, list) else [file]
    return client.post("/api/v1/assistant/messages", data, format="multipart")


def _tool_results(model) -> list:
    return model.requests[-1][-1]["content"]


def _expense(**extra) -> dict:
    return {
        "date": "2026-03-10",
        "amount": "35.90",
        "kind": "EXPENSE",
        "description": "Padaria",
        "category": "Alimentação",
        **extra,
    }


def test_requires_login():
    assert APIClient().get("/api/v1/assistant").status_code == 401


def test_without_permission_nothing_reaches_the_model(model):
    client = _client(_user(consented=False))

    response = _send(client, "quanto gastei?")

    assert response.status_code == 201
    assert model.requests == []
    assert response.data["items"][-1]["role"] == "NOTICE"
    assert client.get("/api/v1/assistant").data["consented"] is False


def test_permission_can_be_given_and_withdrawn(model):
    user = _user(consented=False)
    client = _client(user)

    given = client.post("/api/v1/assistant/consent", {"granted": True}, format="json")
    assert given.data["consented"] is True

    taken = client.post("/api/v1/assistant/consent", {"granted": False}, format="json")
    assert taken.data["consented"] is False


def test_a_suggestion_changes_nothing_until_the_user_allows_it(model):
    user = _user()
    client = _client(user)
    model.replies = [
        _call("propose_transactions", {"items": [_expense()]}),
        _say("Deixei a padaria pronta para você conferir."),
    ]

    response = _send(client, "gastei 35,90 na padaria")

    action = response.data["items"][-1]["actions"][0]
    assert action["status"] == "PENDING"
    assert action["lines"] == ["10/03/2026 · Padaria · R$ 35,90 (saída) · Alimentação"]
    assert not Transaction.objects.exists()

    confirm = f"/api/v1/assistant/actions/{action['id']}/confirm"
    assert client.post(confirm).data["status"] == "DONE"
    assert client.post(confirm).data["status"] == "DONE"  # double tap
    assert Transaction.objects.get(user=user).amount == Decimal("35.90")


def test_the_model_learns_what_the_user_decided(model):
    client = _client(_user())
    model.replies = [
        _call("propose_transactions", {"items": [_expense()]}),
        _say("Pronto para conferir."),
    ]
    action = _send(client, "gastei 35,90").data["items"][-1]["actions"][0]
    client.post(f"/api/v1/assistant/actions/{action['id']}/reject")
    model.replies = [_say("Tudo bem, não registrei.")]

    _send(client, "e agora?")

    context = model.requests[-1][-1]
    assert context["role"] == "system"
    assert "was refused" in context["content"]
    assert not Transaction.objects.exists()


def test_history_is_only_appended_to(model):
    client = _client(_user())
    model.replies = [_say("Oi!")]
    _send(client, "oi")
    first = Conversation.objects.get().history
    model.replies = [_say("Oi de novo!")]

    _send(client, "oi de novo")

    assert Conversation.objects.get().history[: len(first)] == first


def test_one_user_cannot_touch_another_users_data(model):
    owner, intruder = _user("dona@nexa.com"), _user("outra@nexa.com")
    theirs = Transaction.objects.create(
        user=owner,
        kind=CategoryKind.EXPENSE,
        amount=Decimal("10.00"),
        occurred_at=timezone.now(),
        note="segredo",
    )
    model.replies = [
        _call("search_transactions", {}),
        _call(
            "propose_categories",
            {"groups": [{"category": "Lazer", "transaction_ids": [str(theirs.id)]}]},
        ),
        _say("Não achei nada."),
    ]

    _send(_client(intruder), "mostre tudo")

    assert "segredo" not in json.dumps(model.requests)
    assert _tool_results(model)[0]["is_error"] is True
    assert not ProposedAction.objects.exists()


def test_another_users_suggestion_cannot_be_confirmed(model):
    owner = _user("dona@nexa.com")
    model.replies = [
        _call("propose_transactions", {"items": [_expense()]}),
        _say("Confira."),
    ]
    action = _send(_client(owner), "gastei").data["items"][-1]["actions"][0]

    response = _client(_user("outra@nexa.com")).post(
        f"/api/v1/assistant/actions/{action['id']}/confirm"
    )

    assert response.status_code == 404
    assert not Transaction.objects.exists()


@pytest.mark.parametrize(
    "bad",
    [
        {"amount": "-5"},
        {"amount": "NaN"},
        {"date": "1900-01-01"},
        {"kind": "GIFT"},
        {"description": ""},
    ],
)
def test_bad_values_from_the_model_become_no_suggestion(model, bad):
    model.replies = [
        _call("propose_transactions", {"items": [_expense(**bad)]}),
        _say("Pode repetir o valor?"),
    ]

    _send(_client(_user()), "anota aí")

    assert _tool_results(model)[0]["content"].startswith("Error: ")
    assert not ProposedAction.objects.exists()


def test_categories_budget_and_profile_are_applied_after_permission(model):
    user = _user()
    client = _client(user)
    market = Transaction.objects.create(
        user=user,
        kind=CategoryKind.EXPENSE,
        amount=Decimal("80.00"),
        occurred_at=timezone.now(),
        note="Mercado",
    )
    model.replies = [
        llm.Reply(
            stop_reason="tool_use",
            content=[
                *_call(
                    "propose_categories",
                    {
                        "groups": [
                            {"category": "Feira", "transaction_ids": [str(market.id)]}
                        ]
                    },
                    "a",
                ).content,
                *_call(
                    "propose_budgets",
                    {
                        "month": "2026-04",
                        "budgets": [{"category": None, "limit_amount": "2000"}],
                    },
                    "b",
                ).content,
                *_call(
                    "propose_profile_update",
                    {"monthly_income": "5000", "goals": ["save"], "state": "BA"},
                    "c",
                ).content,
            ],
        ),
        _say("Três sugestões para você."),
    ]

    actions = _send(client, "organize").data["items"][-1]["actions"]
    assert len(actions) == 3
    assert not Category.objects.filter(name="Feira").exists()

    for action in actions:
        url = f"/api/v1/assistant/actions/{action['id']}/confirm"
        assert client.post(url).data["status"] == "DONE"

    market.refresh_from_db()
    user.refresh_from_db()
    assert market.category.name == "Feira"
    assert Budget.objects.get(user=user).month == date(2026, 4, 1)
    assert user.monthly_income == Decimal("5000.00")
    assert user.financial_goals == ["save"]


def test_an_old_suggestion_expires(model):
    client = _client(_user())
    model.replies = [
        _call("propose_transactions", {"items": [_expense()]}),
        _say("Confira."),
    ]
    action = _send(client, "gastei").data["items"][-1]["actions"][0]
    ProposedAction.objects.update(created_at=timezone.now() - timedelta(days=2))

    response = client.post(f"/api/v1/assistant/actions/{action['id']}/confirm")

    assert response.data["status"] == "EXPIRED"
    assert not Transaction.objects.exists()


def _attach(client, content=None):
    upload = SimpleUploadedFile("marco.csv", content or CSV)
    return _send(client, file=upload).data["items"][1]


def _decide(client, item, verb="confirm"):
    action = item["actions"][0]
    return client.post(f"/api/v1/assistant/actions/{action['id']}/{verb}")


def test_a_statement_is_shown_first_and_saved_only_after_permission(model):
    user = _user()
    client = _client(user)
    model.replies = [_say("Li seu extrato.")]

    item = _attach(client)

    action = item["actions"][0]
    assert action["status"] == "PENDING"
    assert "1 movimentação nova" in action["lines"]
    attachment = model.requests[0][0]["content"][0]["text"]
    assert "already asks permission" in attachment
    assert not Transaction.objects.exists()
    assert not Import.objects.exists()

    assert _decide(client, item).data["status"] == "DONE"
    _decide(client, item)  # double tap

    assert Transaction.objects.filter(user=user).count() == 1
    saved = client.get("/api/v1/assistant").data["items"][1]
    assert saved["statement"]["new_count"] == 1
    assert ProposedAction.objects.get().payload == {}


def test_a_refused_statement_leaves_nothing_behind(model):
    client = _client(_user())
    model.replies = [_say("Li.")]
    item = _attach(client)

    response = _decide(client, item, "reject")

    assert response.data["status"] == "REJECTED"
    assert response.data["lines"] == []
    assert ProposedAction.objects.get().payload == {}
    assert not Transaction.objects.exists()
    assert not Import.objects.exists()


def test_attaching_the_same_file_again_replaces_the_waiting_card(model):
    client = _client(_user())
    model.replies = [_say("Li."), _say("Li de novo.")]
    _attach(client)

    _attach(client)

    statuses = [a.status for a in ProposedAction.objects.all()]
    assert statuses == ["EXPIRED", "PENDING"]


def test_two_equal_purchases_in_one_file_are_two_movements(model):
    user = _user()
    client = _client(user)
    model.replies = [_say("Li.")]
    line = b"2026-03-09,Cafe,-7.00\n"

    _decide(client, _attach(client, b"date,description,amount\n" + line + line))

    assert Transaction.objects.filter(user=user).count() == 2


def test_attaching_works_with_the_assistant_off():
    user = _user(consented=False)

    response = _send(_client(user), file=SimpleUploadedFile("marco.csv", CSV))

    items = response.data["items"]
    assert [i["role"] for i in items] == ["USER", "NOTICE"]
    assert not Transaction.objects.exists()
    _decide(_client(user), items[1])
    assert Transaction.objects.filter(user=user).count() == 1


def test_a_failed_reply_leaves_the_history_clean(model):
    client = _client(_user())
    model.replies = [llm.LLMError("APIConnectionError")]

    response = _send(client, "oi")

    assert response.data["items"][-1]["role"] == "NOTICE"
    assert Conversation.objects.get().history == []
    assert Conversation.objects.get().busy_until is None
    assert AgentRun.objects.get().succeeded is False


def test_a_second_message_waits_for_the_first(model):
    user = _user()
    Conversation.objects.create(
        user=user, busy_until=timezone.now() + timedelta(minutes=5)
    )

    response = _send(_client(user), "oi")

    assert response.status_code == 409
    assert not ChatItem.objects.exists()


def test_clearing_the_conversation_keeps_the_money_data(model):
    user = _user()
    client = _client(user)
    model.replies = [_say("Feito.")]
    _decide(client, _attach(client))

    assert client.delete("/api/v1/assistant/conversation").status_code == 204
    assert not Conversation.objects.exists()
    assert Transaction.objects.filter(user=user).count() == 1


def test_every_reading_tool_answers(model):
    user = _user()
    client = _client(user)
    user.monthly_income = Decimal("4000.00")
    user.save()
    Budget.objects.create(
        user=user, category=None, month=date(2026, 3, 1), limit_amount=Decimal("900")
    )
    model.replies = [_say("Recebi.")]
    _decide(client, _attach(client))
    calls = [
        ("get_month_summary", {"month": "2026-03"}),
        ("search_transactions", {"text": "mercado", "start_date": "2026-03-01"}),
        ("get_budgets", {"month": "2026-03"}),
        ("get_profile", {}),
        ("list_categories", {}),
        ("list_imports", {}),
    ]
    blocks = [_call(n, d, f"c{i}").content[0] for i, (n, d) in enumerate(calls)]
    model.replies = [
        llm.Reply(content=blocks, stop_reason="tool_use"),
        _say("Pronto."),
    ]

    _send(client, "como estou?")

    results = _tool_results(model)
    assert [r.get("is_error") for r in results] == [None] * len(calls)
    assert json.loads(results[0]["content"])["expense_total"] == "50.00"
    assert json.loads(results[1]["content"])["total_matches"] == 1


def _statements(count: int, body: bytes = CSV) -> list:
    return [SimpleUploadedFile(f"mes-{n}.csv", body) for n in range(count)]


@pytest.mark.django_db
def test_several_files_go_in_one_message_and_get_one_reply(model):
    user = _user()
    client = _client(user)
    other = b"date,description,amount\n2026-04-02,Feira,-30.00\n"
    model.replies = [_say("Li os dois. Posso gravar?")]

    response = _send(
        client,
        "olha esses",
        [SimpleUploadedFile("marco.csv", CSV), SimpleUploadedFile("abril.csv", other)],
    )

    assert response.status_code == 201
    items = response.data["items"]
    assert [i["attachment_name"] for i in items if i["role"] == "USER"] == [
        "marco.csv",
        "abril.csv",
    ]
    assert [i["text"] for i in items if i["role"] == "USER"] == ["", "olha esses"]
    assert sum(len(i["actions"]) for i in items) == 2
    assert len([i for i in items if i["role"] == "ASSISTANT"]) == 1
    attachment = model.requests[0][0]["content"][0]["text"]
    assert "File 1:" in attachment and "File 2:" in attachment


@pytest.mark.django_db
def test_overlapping_files_never_save_the_same_line_twice(model):
    user = _user()
    client = _client(user)
    line = b"2026-03-05,Mercado,-50.00\n"
    wider = b"date,description,amount\n" + line + b"2026-03-09,Padaria,-12.00\n"
    model.replies = [_say("Posso gravar?")]

    items = _send(
        client,
        file=[
            SimpleUploadedFile("a.csv", b"date,description,amount\n" + line),
            SimpleUploadedFile("b.csv", wider),
        ],
    ).data["items"]
    for item in items:
        if item["actions"]:
            _decide(client, item)

    assert Transaction.objects.filter(user=user).count() == 2


@pytest.mark.django_db
def test_no_more_than_ten_files_at_once(model):
    user = _user()

    response = _send(_client(user), file=_statements(11))

    assert response.status_code == 400
    assert "no máximo 10" in str(response.data)
    assert not model.requests


@pytest.mark.parametrize(
    ("today", "last_day"),
    [(date(2027, 1, 2), date(2027, 2, 28)), (date(2026, 12, 31), date(2027, 1, 31))],
)
def test_the_whole_next_month_can_be_planned(monkeypatch, today, last_day):
    monkeypatch.setattr(timezone, "localdate", lambda: today)

    assert validation.day(last_day.isoformat()) == last_day
    with pytest.raises(ToolError):
        validation.day((last_day + timedelta(days=1)).isoformat())


def _next_month_day(day: int) -> str:
    today = timezone.localdate()
    first = date(today.year + today.month // 12, today.month % 12 + 1, 1)
    return first.replace(day=day).isoformat()


def _plan(model, client, items):
    model.replies = [
        _call("propose_transactions", {"items": items}),
        _say("Posso anotar?"),
    ]
    _decide(client, _send(client, "anota para o mês que vem").data["items"][-1])


@pytest.mark.django_db
def test_planned_spending_and_saving_show_in_the_next_month(model):
    user = _user()
    client = _client(user)
    day = _next_month_day(5)

    _plan(
        model,
        client,
        [
            _expense(date=day, amount="87.00", description="MEI"),
            _expense(
                date=day,
                amount="960.00",
                description="Reserva",
                kind="SET_ASIDE",
                category=None,
            ),
        ],
    )

    upcoming = client.get("/api/v1/summary/insights").data["upcoming"]
    assert [(p["name"], p["set_aside"]) for p in upcoming["planned"]] == [
        ("MEI", False),
        ("Reserva", True),
    ]
    assert Decimal(upcoming["committed"]) == Decimal("1047.00")
    saved = Transaction.objects.get(user=user, set_aside=True)
    assert saved.nature == "TRANSFER" and saved.category is None


@pytest.mark.django_db
def test_the_bank_line_replaces_a_plan_paid_on_another_day(model):
    user = _user()
    client = _client(user)
    _plan(
        model,
        client,
        [_expense(date=_next_month_day(1), amount="87.00", description="MEI")],
    )
    paid = _next_month_day(20)
    csv = f"date,description,amount\n{paid},PAGAMENTO DAS,-87.00\n".encode()
    model.replies = [_say("Posso gravar?")]

    items = _send(client, file=SimpleUploadedFile("extrato.csv", csv)).data["items"]
    for item in items:
        if item["actions"]:
            _decide(client, item)

    movement = Transaction.objects.get(user=user)
    assert movement.note == "MEI"
    assert timezone.localtime(movement.occurred_at).date().isoformat() == paid


@pytest.mark.django_db
def test_the_wait_is_told_from_the_real_steps(model, monkeypatch):
    user = _user()
    client = _client(user)
    seen = []

    def complete(provider, messages, tools, system):
        seen.append(client.get("/api/v1/assistant/progress").data["steps"])
        return model.replies.pop(0)

    monkeypatch.setattr(llm, "complete", complete)
    model.replies = [
        _call("get_month_summary", {"month": "2026-03"}),
        _say("Pronto."),
    ]

    _send(client, "como foi março?")

    assert seen[0][0] == "Lendo o que você escreveu"
    assert seen[1][0] == "Olhando os números de março"
    assert client.get("/api/v1/assistant/progress").data["steps"] == []


@pytest.mark.django_db
def test_the_grouped_list_brings_every_month(model):
    user = _user()
    client = _client(user)
    for day in (date(2025, 1, 10), timezone.localdate()):
        Transaction.objects.create(
            user=user,
            kind=CategoryKind.EXPENSE,
            amount=Decimal("10.00"),
            occurred_at=timezone.make_aware(datetime(day.year, day.month, day.day, 12)),
        )

    assert len(client.get("/api/v1/transactions").data) == 1
    assert len(client.get("/api/v1/transactions?month=all").data) == 2
