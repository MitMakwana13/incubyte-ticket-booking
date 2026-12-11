"""Application factory: wires settings, the database and the routers together."""

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

from app.config import Settings
from app.database import build_session_factory
from app.errors import (
    AuthenticationError,
    BusinessRuleError,
    ConflictError,
    DomainError,
    NotFoundError,
    PermissionDeniedError,
)
from app.routers import auth, bookings, events

_STATUS_BY_ERROR = {
    AuthenticationError: status.HTTP_401_UNAUTHORIZED,
    PermissionDeniedError: status.HTTP_403_FORBIDDEN,
    NotFoundError: status.HTTP_404_NOT_FOUND,
    ConflictError: status.HTTP_409_CONFLICT,
    BusinessRuleError: status.HTTP_400_BAD_REQUEST,
}


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_env()
    app = FastAPI(title="Event Ticket Booking API")
    app.state.settings = settings
    app.state.session_factory = build_session_factory(settings.database_url)

    @app.exception_handler(DomainError)
    def _domain_error(_request: Request, error: DomainError) -> JSONResponse:
        code = next(c for kind, c in _STATUS_BY_ERROR.items() if isinstance(error, kind))
        return JSONResponse(status_code=code, content={"detail": str(error)})

    app.include_router(auth.router)
    app.include_router(events.router)
    app.include_router(bookings.router)
    return app
