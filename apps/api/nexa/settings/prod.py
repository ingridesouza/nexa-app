from .base import *  # noqa

from django.core.exceptions import ImproperlyConfigured

DEBUG = env.bool("DEBUG", default=False)

# Placeholder values compared against, never used as credentials.
_INSECURE_DEFAULTS = {
    "SECRET_KEY": "change-me",  # nosec B105
    "DB_PASSWORD": "nexa",  # nosec B105
    "POSTGRES_PASSWORD": "nexa",  # nosec B105
}
for _var, _default in _INSECURE_DEFAULTS.items():
    if env(_var, default=_default) == _default:
        raise ImproperlyConfigured(
            f"{_var} is still set to its insecure default value. "
            "Set a real value via environment variable before running in production."
        )

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = env.bool("SECURE_SSL_REDIRECT", default=True)
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True
CSRF_COOKIE_HTTPONLY = True
AUTH_COOKIE_SECURE = True

SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_HSTS_SECONDS = env.int("SECURE_HSTS_SECONDS", default=60 * 60 * 24 * 30)
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
X_FRAME_OPTIONS = "DENY"
