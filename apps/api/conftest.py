import pytest


@pytest.fixture(autouse=True)
def _no_ai_calls(settings):
    """A developer's real key must never be used, or billed, by the tests."""
    settings.ANTHROPIC_API_KEY = ""
    settings.DEEPSEEK_API_KEY = ""
