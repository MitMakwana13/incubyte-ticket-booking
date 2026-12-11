"""Booking endpoints under /api/bookings, always scoped to the logged-in user."""

from fastapi import APIRouter, Depends

from app.dependencies import get_booking_service, get_current_user
from app.models import User
from app.schemas import BookingOut
from app.services.bookings import BookingService

router = APIRouter(prefix="/api/bookings", tags=["bookings"])


@router.get("/me", response_model=list[BookingOut])
def my_bookings(
    user: User = Depends(get_current_user),
    bookings: BookingService = Depends(get_booking_service),
):
    return bookings.for_user(user)


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    user: User = Depends(get_current_user),
    bookings: BookingService = Depends(get_booking_service),
):
    return bookings.cancel(user, booking_id)
