"""Middleware inayoongeza "/" mwishoni mwa njia za API bila kuredirect.

Endpoint zote zimeandikwa na "/" mwishoni (mf. `/api/churches/`), kama API ya zamani.
Mteja akiita `/api/churches`, badala ya redirect 307 (ambayo nyuma ya proxy
humpeleka mteja kwenye anwani ya ndani ya server), njia inarekebishwa hapa hapa.
"""

from starlette.types import ASGIApp, Receive, Scope, Send


class TrailingSlashMiddleware:
    def __init__(self, app: ASGIApp, prefix: str = "/api/", exclude: tuple[str, ...] = ()) -> None:
        self.app = app
        self.prefix = prefix
        self.exclude = set(exclude)

    def _needs_slash(self, path: str) -> bool:
        return (
            path.startswith(self.prefix)
            and not path.endswith("/")
            and path not in self.exclude
        )

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http" and self._needs_slash(scope["path"]):
            scope = dict(scope)
            scope["path"] = scope["path"] + "/"
            if scope.get("raw_path"):
                scope["raw_path"] = scope["raw_path"] + b"/"
        await self.app(scope, receive, send)
