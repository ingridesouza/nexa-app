from django.conf import settings


def set_auth_cookies(response, *, access: str, refresh: str | None = None) -> None:
    """Sets the HttpOnly auth cookies the web app relies on.

    Native clients ignore these entirely (they read the tokens from the
    response body instead) - this is additive, never a replacement for
    that body.
    """
    response.set_cookie(
        settings.AUTH_COOKIE_ACCESS,
        access,
        httponly=True,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite=settings.AUTH_COOKIE_SAMESITE,
        path="/",
    )
    if refresh is not None:
        response.set_cookie(
            settings.AUTH_COOKIE_REFRESH,
            refresh,
            httponly=True,
            secure=settings.AUTH_COOKIE_SECURE,
            samesite=settings.AUTH_COOKIE_SAMESITE,
            path="/",
        )


def clear_auth_cookies(response) -> None:
    response.delete_cookie(settings.AUTH_COOKIE_ACCESS, path="/")
    response.delete_cookie(settings.AUTH_COOKIE_REFRESH, path="/")
