"""One chat turn: the attachment, the model's tool loop and the user's decisions."""

import json
import logging
import time
from datetime import timedelta

from django.db import transaction as db_transaction
from django.db.models import Max, Q
from django.utils import timezone

from apps.core import ai
from apps.core.redact import redact
from apps.imports.readers.base import ReaderError, ReceiptFound
from apps.imports.services import DuplicateImport, read_new_statement

from . import llm, progress, proposals, tools
from .errors import ToolError
from .models import (
    ActionKind,
    ActionStatus,
    AgentRun,
    ChatItem,
    Conversation,
    ItemRole,
    ProposedAction,
)
from .prompt import SYSTEM_PROMPT
from .statement_card import draft_statement

logger = logging.getLogger(__name__)

MAX_STEPS = 8
MAX_HISTORY_CHARS = 600_000
BUSY_FOR = timedelta(minutes=15)
ACTION_LIFETIME = timedelta(hours=24)

NEEDS_CONSENT = "Para conversar comigo, primeiro permita o envio dos dados."
NOT_CONFIGURED = (
    "A conversa ainda não está ligada neste servidor. "
    "Você já pode anexar extratos e faturas."
)
REPLY_FAILED = "Não consegui responder agora. Tente de novo em instantes."
REFUSED = "Não posso ajudar com esse pedido."
TOO_LONG = "Essa conversa ficou muito longa. Apague-a para começar outra."

# What the user agrees to. Keep it true to what llm.py and the readers send.
CONSENT_TEXT = {
    "anthropic": (
        "Vão para a Anthropic, nos Estados Unidos: o que você escrever, suas "
        "movimentações, o que informou no perfil e os PDFs e fotos que anexar, "
        "inteiros. A empresa pode guardar o que recebe por até 30 dias."
    ),
    "deepseek": (
        "Vão para a DeepSeek, na China: o que você escrever, suas movimentações, "
        "o que informou no perfil, fotos que anexar e o texto de PDFs que o Nexa "
        "não souber ler sozinho. CPF e número de conta são ocultados dos textos, "
        "mas não das fotos. A política da empresa permite guardar esses dados e "
        "usá-los para treinar os modelos dela."
    ),
}

_DECISION_WORDS = {
    ActionStatus.DONE: "approved and done",
    ActionStatus.REJECTED: "refused",
    ActionStatus.EXPIRED: "expired without an answer",
    ActionStatus.FAILED: "approved but it failed",
}


class Busy(Exception):
    """The previous message is still being answered."""


class TurnFailed(Exception):
    pass


def current_conversation(user) -> Conversation | None:
    return Conversation.objects.filter(user=user).order_by("-created_at").first()


def _add_item(conversation, role, **fields) -> ChatItem:
    last = conversation.items.aggregate(last=Max("position"))["last"] or 0
    return ChatItem.objects.create(
        conversation=conversation, role=role, position=last + 1, **fields
    )


def _add_action(user, item, draft) -> None:
    ProposedAction.objects.create(
        user=user,
        item=item,
        kind=draft.kind,
        payload=draft.payload,
        title=draft.title,
        lines=draft.lines,
    )


def _acquire(conversation) -> None:
    now = timezone.now()
    free = Q(busy_until__isnull=True) | Q(busy_until__lt=now)
    if not Conversation.objects.filter(free, id=conversation.id).update(
        busy_until=now + BUSY_FOR
    ):
        raise Busy


def _tell(conversation, phrases: list[str]) -> None:
    Conversation.objects.filter(id=conversation.id).update(progress=phrases)


def current_step(user) -> list[str]:
    conversation = current_conversation(user)
    busy = conversation and conversation.busy_until
    if not busy or busy < timezone.now():
        return []
    return conversation.progress


def _handle_attachment(conversation, user, raw: bytes, name: str):
    """Reads the file. Returns what to show and what to tell the model."""
    try:
        info, result, file_hash = read_new_statement(user, raw, name)
    except DuplicateImport:
        item = _add_item(
            conversation, ItemRole.NOTICE, text="Esse arquivo já tinha sido importado."
        )
        return item, "The attached file had already been imported before."
    except ReceiptFound as found:
        rows = [
            {
                "date": t.occurred_at.isoformat(),
                "amount": str(abs(t.amount)),
                "kind": "INCOME" if t.amount > 0 else "EXPENSE",
                "description": t.description,
                "category": None,
            }
            for t in found.transactions
        ]
        try:
            draft = proposals.draft(user, "propose_transactions", {"items": rows})
        except ToolError:
            item = _add_item(
                conversation,
                ItemRole.NOTICE,
                text="Li o comprovante, mas não consegui entender os valores.",
            )
            return item, "A receipt was attached but its values could not be read."
        item = _add_item(
            conversation,
            ItemRole.NOTICE,
            text="Li o comprovante. Posso registrar?",
        )
        _add_action(user, item, draft)
        return item, (
            "The attachment was a receipt. A card to record it is already on "
            "screen waiting for approval; do not propose it again."
        )
    except ReaderError as exc:
        item = _add_item(conversation, ItemRole.NOTICE, text=str(exc))
        return item, f"The attached file could not be read: {exc}"

    return _offer_statement(conversation, user, info, result, file_hash)


def _offer_statement(conversation, user, info, result, file_hash: str):
    """Shows what was read. Saving waits for the user's tap."""
    draft, summary = draft_statement(user, info, result, file_hash)
    if draft is None:
        message = (
            "Tudo o que está nesse arquivo já está no Nexa."
            if result.transactions
            else "Não encontrei movimentações nesse arquivo."
        )
        item = _add_item(conversation, ItemRole.NOTICE, text=message)
        return item, f"The attached file brought nothing new to save: {message}"

    # The same file attached again replaces the card that was waiting.
    _discard_statements(
        ProposedAction.objects.filter(user=user, payload__file_hash=file_hash)
    )
    item = _add_item(conversation, ItemRole.NOTICE, text="Li o arquivo.")
    _add_action(user, item, draft)
    return item, (
        "A statement was read. The card on screen already asks permission to save "
        "it; do not propose it again: " + json.dumps(summary, ensure_ascii=False)
    )


def _discard_statements(actions) -> None:
    """A reading nobody allowed is not kept."""
    actions.filter(
        kind=ActionKind.IMPORT_STATEMENT, status=ActionStatus.PENDING
    ).update(
        status=ActionStatus.EXPIRED, payload={}, lines=[], updated_at=timezone.now()
    )


def discard_old_statements(user) -> None:
    _discard_statements(
        ProposedAction.objects.filter(
            user=user, created_at__lt=timezone.now() - ACTION_LIFETIME
        )
    )


def send_message(user, text: str, uploads=()) -> list[ChatItem]:
    """Returns the items this message added to the chat."""
    discard_old_statements(user)
    conversation = current_conversation(user) or Conversation.objects.create(user=user)
    _acquire(conversation)
    try:
        # One bubble per file; what the person wrote goes with the last one.
        names = [upload.name[:120] for upload in uploads] or [""]
        sent = [
            _add_item(
                conversation,
                ItemRole.USER,
                text=text if number == len(names) else "",
                attachment_name=name,
            )
            for number, name in enumerate(names, start=1)
        ]
        first = sent[0]
        notes = []
        for number, upload in enumerate(uploads, start=1):
            # Read one at a time, so ten large files are never all in memory.
            _tell(conversation, progress.reading_file(number, len(uploads)))
            _item, told = _handle_attachment(
                conversation, user, upload.read(), upload.name
            )
            notes.append(f"File {number}: {told}" if len(uploads) > 1 else told)
        note = "\n".join(notes) or None

        provider = ai.active_provider()
        if ai.has_consent(user, provider):
            _reply(conversation, user, provider, text, note)
        elif text:
            _add_item(
                conversation,
                ItemRole.NOTICE,
                text=NEEDS_CONSENT if provider else NOT_CONFIGURED,
            )
        return list(conversation.items.filter(position__gte=first.position))
    finally:
        Conversation.objects.filter(id=conversation.id).update(
            busy_until=None, progress=[]
        )


def _run_tool(user, block: dict, drafts: list) -> dict:
    result = {"type": "tool_result", "tool_use_id": block["id"]}
    try:
        result["content"] = tools.run(user, block["name"], block["input"], drafts)
    except (ToolError, KeyError, TypeError, AttributeError) as exc:
        message = str(exc) if isinstance(exc, ToolError) else "Invalid input."
        # Some services ignore is_error, so the text says it too.
        result.update(content=f"Error: {message}", is_error=True)
    return result


def _reply(conversation, user, provider, text: str, attachment_note) -> None:
    conversation.refresh_from_db(fields=["history", "provider"])
    if conversation.provider != provider.name:
        conversation.history, conversation.provider = [], provider.name
    if len(json.dumps(conversation.history)) > MAX_HISTORY_CHARS:
        _add_item(conversation, ItemRole.NOTICE, text=TOO_LONG)
        return

    decided = list(
        ProposedAction.objects.filter(
            item__conversation=conversation, reported=False
        ).exclude(status=ActionStatus.PENDING)
    )
    content = []
    if attachment_note:
        content.append(
            {"type": "text", "text": f"<anexo>\n{redact(attachment_note)}\n</anexo>"}
        )
    content.append(
        {"type": "text", "text": redact(text) or "(anexou um arquivo, sem texto)"}
    )
    # Server facts only: this message carries operator authority.
    context = f"Today is {timezone.localdate().isoformat()}."
    if decided:
        context += " Since your last reply the user decided on screen: " + "; ".join(
            f"'{a.title}' was {_DECISION_WORDS[a.status]}" for a in decided
        )
    messages = [
        *conversation.history,
        {"role": "user", "content": content},
        {"role": "system", "content": context},
    ]

    run = AgentRun(user=user, model=provider.model, tools=[])
    started = time.monotonic()
    drafts: list = []
    try:
        _tell(conversation, progress.READING_MESSAGE)
        for _step in range(MAX_STEPS):
            reply = llm.complete(provider, messages, tools.TOOLS, SYSTEM_PROMPT)
            run.steps += 1
            run.model = reply.model
            for key, value in reply.usage.items():
                setattr(run, key, getattr(run, key) + value)
            messages.append({"role": "assistant", "content": reply.content})
            if reply.stop_reason != "tool_use":
                break
            calls = [b for b in reply.content if b["type"] == "tool_use"]
            run.tools += [call["name"] for call in calls]
            _tell(conversation, progress.after_tools(calls))
            messages.append(
                {
                    "role": "user",
                    "content": [_run_tool(user, call, drafts) for call in calls],
                }
            )
        if reply.stop_reason == "refusal":
            # The refused turn is left out of the history.
            _finish_run(run, started, succeeded=False)
            _add_item(conversation, ItemRole.NOTICE, text=REFUSED)
            return
        if reply.stop_reason != "end_turn":
            raise TurnFailed(reply.stop_reason)
    except (llm.LLMError, TurnFailed) as exc:
        logger.warning("assistant_turn_failed reason=%s", exc)
        _finish_run(run, started, succeeded=False)
        _add_item(conversation, ItemRole.NOTICE, text=REPLY_FAILED)
        return

    answer = "\n\n".join(
        block["text"].strip()
        for block in reply.content
        if block["type"] == "text" and block["text"].strip()
    )
    with db_transaction.atomic():
        conversation.history = messages
        conversation.save(update_fields=["history", "provider", "updated_at"])
        item = _add_item(
            conversation,
            ItemRole.ASSISTANT,
            text=answer or "Deixei pronto. Posso gravar?",
        )
        for draft in drafts:
            _add_action(user, item, draft)
        ProposedAction.objects.filter(id__in=[a.id for a in decided]).update(
            reported=True
        )
        _finish_run(run, started, succeeded=True)


def _finish_run(run: AgentRun, started: float, succeeded: bool) -> None:
    run.duration_ms = int((time.monotonic() - started) * 1000)
    run.succeeded = succeeded
    run.save()


def decide(user, action: ProposedAction, approve: bool) -> ProposedAction:
    """Runs or discards a proposal, once."""
    pending = ProposedAction.objects.filter(
        id=action.id, user=user, status=ActionStatus.PENDING
    )
    if approve and timezone.now() - action.created_at > ACTION_LIFETIME:
        pending.update(status=ActionStatus.EXPIRED, updated_at=timezone.now())
    elif not approve:
        pending.update(status=ActionStatus.REJECTED, updated_at=timezone.now())
    else:
        try:
            with db_transaction.atomic():
                # Claiming first means a double tap cannot run it twice.
                if pending.update(status=ActionStatus.DONE, updated_at=timezone.now()):
                    saved = proposals.apply(user, action.kind, action.payload)
                    if saved:
                        ChatItem.objects.filter(id=action.item_id).update(
                            import_batch=saved
                        )
        except Exception as exc:  # noqa: BLE001 - any failure must be shown
            logger.warning("assistant_action_failed error=%s", type(exc).__name__)
            pending.update(status=ActionStatus.FAILED, updated_at=timezone.now())
    action.refresh_from_db()
    # Once decided, the reading of a statement has no reason to be kept.
    if action.kind == ActionKind.IMPORT_STATEMENT and action.payload:
        if action.status != ActionStatus.PENDING:
            action.payload, action.lines = {}, []
            action.save(update_fields=["payload", "lines", "updated_at"])
    return action
