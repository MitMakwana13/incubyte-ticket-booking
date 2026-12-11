"""Event endpoints under /api/events. All require a token; changes require an admin."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.dependencies import (
    get_booking_service,
    get_current_user,
    get_event_service,
    require_admin,
)
from app.models import User
from app.schemas import (
    AddSeatsRequest,
    BookingOut,
    BookingRequest,
    EventCreate,
    EventDetails,
    EventFilters,
    EventOut,
)
from app.services.bookings import BookingService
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


@router.put("/{event_id}", response_model=EventOut, dependencies=[Depends(require_admin)])
def update_event(
    event_id: int, body: EventDetails, events: EventService = Depends(get_event_service)
):
    return events.update(event_id, body)


@router.delete(
    "/{event_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)]
)
def delete_event(event_id: int, events: EventService = Depends(get_event_service)) -> None:
    events.delete(event_id)


@router.post("/{event_id}/book", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def book_tickets(
    event_id: int,
    body: BookingRequest,
    user: User = Depends(get_current_user),
    bookings: BookingService = Depends(get_booking_service),
):
    return bookings.book(user, event_id, body.tickets)


@router.post(
    "/{event_id}/add-seats", response_model=EventOut, dependencies=[Depends(require_admin)]
)
def add_seats(
    event_id: int, body: AddSeatsRequest, events: EventService = Depends(get_event_service)
):
    return events.add_seats(event_id, body.seats)
