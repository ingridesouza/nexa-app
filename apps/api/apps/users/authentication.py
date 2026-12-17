from django.conf import settings
from rest_framework.authentication import SessionAuthentication
from rest_framework_simplejwt.authentication import JWTAuthentication


class CookieJWTAuthentication(JWTAuthentication):
    """JWT auth that also accepts the token from an HttpOnly cookie.

    Native clients keep sending `Authorization: Bearer <token>` (checked
    first, unchanged behaviour). The web app has nowhere secure to put
    that header's value, so when the header is absent this falls back to
    the `AUTH_COOKIE_ACCESS` cookie the login/refresh views set.

    Header-based auth is not vulnerable to CSRF (a malicious page cannot
    set a custom Authorization header on a cross-site request), but
    cookie-based auth is, since the browser attaches cookies
    automatically. So the cookie path - and only that path - enforces the
    same double-submit CSRF check Django's own SessionAuthentication uses.
    """

    def authenticate(self, request):
        header_result = super().authenticate(request)
        if header_result is not None:
            return header_result

        raw_token = request.COOKIES.get(settings.AUTH_COOKIE_ACCESS)
        if raw_token is None:
            return None

        validated_token = self.get_validated_token(raw_token)
        SessionAuthentication().enforce_csrf(request)
        return self.get_user(validated_token), validated_token
