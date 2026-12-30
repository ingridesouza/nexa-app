"""The one place the chat talks to the AI service."""

from dataclasses import dataclass, field

import anthropic

from apps.core.ai import Provider

MAX_OUTPUT_TOKENS = 16000
REQUEST_TIMEOUT_SECONDS = 180


@dataclass
class Reply:
    content: list[dict]
    stop_reason: str
    model: str = ""
    usage: dict = field(default_factory=dict)


class LLMError(Exception):
    """The service could not be reached or returned nothing usable."""


def _as_history(block) -> dict:
    data = block.to_dict()
    # Added by the SDK's parsing helpers; the API rejects it on the way back.
    data.pop("parsed_output", None)
    return data


def _stream_claude(client, request: dict, tools: list):
    # No "fallbacks": this model has no server-side one, so a refusal is
    # handled by the caller.
    return client.beta.messages.stream(
        betas=["thinking-binding-controls-2026-08-01"],
        # Conversations are stored and replayed. If a deploy changes the
        # prompt or tools, drop old reasoning instead of failing the chat.
        thinking={
            "type": "adaptive",
            "block_binding": {"prefix_mismatch_behavior": "drop_block"},
        },
        output_config={"effort": "medium"},
        cache_control={"type": "ephemeral"},
        tools=[{**tool, "eager_input_streaming": True} for tool in tools],
        **request,
    )


def _stream_compatible(client, request: dict, tools: list):
    # Claude-only options are left out, and "strict" is not supported: every
    # tool input is validated by our own code anyway.
    return client.messages.stream(
        output_config={"effort": "high"},
        tools=[{k: v for k, v in tool.items() if k != "strict"} for tool in tools],
        **request,
    )


def complete(provider: Provider, messages: list, tools: list, system: str) -> Reply:
    client = provider.client(REQUEST_TIMEOUT_SECONDS)
    open_stream = _stream_claude if provider.is_anthropic else _stream_compatible
    request = {
        "model": provider.model,
        "max_tokens": MAX_OUTPUT_TOKENS,
        "system": system,
        "messages": messages,
    }
    try:
        with open_stream(client, request, tools) as stream:
            response = stream.get_final_message()
    except (anthropic.APIError, ValueError) as exc:
        # The status tells apart a bad key (401) from no credit (402). The
        # message is left out: it may quote the conversation.
        status = getattr(exc, "status_code", "")
        raise LLMError(f"{type(exc).__name__} {status}".strip()) from exc

    usage = response.usage
    return Reply(
        content=[_as_history(block) for block in response.content],
        stop_reason=response.stop_reason,
        model=response.model,
        usage={
            "input_tokens": usage.input_tokens or 0,
            "output_tokens": usage.output_tokens or 0,
            "cache_read_tokens": usage.cache_read_input_tokens or 0,
            "cache_write_tokens": usage.cache_creation_input_tokens or 0,
        },
    )
