"""Which AI service this server uses, and whether the user allowed it.

Both speak the same protocol, so one SDK serves them; what differs is listed
here and at the few places that check `is_anthropic`.
"""

from dataclasses import dataclass

import anthropic
from django.conf import settings


@dataclass(frozen=True)
class Provider:
    name: str
    model: str
    api_key: str
    base_url: str | None = None

    @property
    def is_anthropic(self) -> bool:
        return self.name == "anthropic"

    def client(self, timeout: float) -> anthropic.Anthropic:
        # An explicit key keeps any other credential in the environment from
        # being sent along.
        return anthropic.Anthropic(
            api_key=self.api_key,
            base_url=self.base_url,
            timeout=timeout,
            max_retries=1,
        )


def active_provider() -> Provider | None:
    if settings.ANTHROPIC_API_KEY:
        return Provider(
            name="anthropic",
            model="claude-haiku-5-5",
            api_key=settings.ANTHROPIC_API_KEY,
        )
    if settings.DEEPSEEK_API_KEY:
        return Provider(
            name="deepseek",
            model="deepseek-flash",
            api_key=settings.DEEPSEEK_API_KEY,
            base_url=settings.DEEPSEEK_BASE_URL,
        )
    return None


def has_consent(user, provider: Provider | None) -> bool:
    return bool(
        provider
        and user.assistant_consent_at
        and user.assistant_consent_provider == provider.name
    )


def allowed_provider(user) -> Provider | None:
    """The service this user's data may be sent to, if any."""
    provider = active_provider()
    return provider if has_consent(user, provider) else None
