"""Event endpoints under /api/events. All require a token; changes require an admin."""

from fastapi import APIRouter, Depends, status

from app.dependencies import get_event_service, require_admin
from app.schemas import EventCreate, EventOut
from app.services.events import EventService

router = APIRouter(prefix="/api/events", tags=["events"])


@router.post(
    "",
    response_model=EventOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_event(body: EventCreate, events: EventService = Depends(get_event_service)):
    return events.create(body)
