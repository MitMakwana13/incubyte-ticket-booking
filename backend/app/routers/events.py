"""Event endpoints under /api/events. All require a token; changes require an admin."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.dependencies import get_current_user, get_event_service, require_admin
from app.schemas import EventCreate, EventFilters, EventOut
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


@router.get("", response_model=list[EventOut], dependencies=[Depends(get_current_user)])
def list_upcoming_events(events: EventService = Depends(get_event_service)):
    return events.upcoming()


@router.get("/search", response_model=list[EventOut], dependencies=[Depends(get_current_user)])
def search_events(
    filters: Annotated[EventFilters, Query()], events: EventService = Depends(get_event_service)
):
    return events.upcoming(filters)
