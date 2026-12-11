"""Request and response bodies of the API."""

import re
from datetime import UTC, datetime
from decimal import Decimal
from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, PlainSerializer, field_validator

_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class Credentials(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def normalise_email(cls, value: str) -> str:
        email = value.strip().lower()
        if not _EMAIL.match(email):
            raise ValueError("must be a valid email address")
        return email


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    is_admin: bool


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class Category(StrEnum):
    CONCERT = "concert"
    CONFERENCE = "conference"
    SPORTS = "sports"
    THEATRE = "theatre"


# Exact Decimal inside the app, a plain JSON number on the wire.
Money = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]


class EventDetails(BaseModel):
    """Everything about an event except its seat count (seats change via bookings/add-seats)."""

    model_config = ConfigDict(str_strip_whitespace=True)

    code: str = Field(min_length=1, max_length=40)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: Category
    starts_at: datetime
    ticket_price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)

    @field_validator("code")
    @classmethod
    def normalise_code(cls, value: str) -> str:
        return value.upper()

    @field_validator("starts_at")
    @classmethod
    def assume_utc_when_no_zone(cls, value: datetime) -> datetime:
        return value.replace(tzinfo=UTC) if value.tzinfo is None else value


class EventCreate(EventDetails):
    seats_available: int = Field(ge=0)


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    venue: str
    category: Category
    starts_at: datetime
    ticket_price: Money
    seats_available: int


class EventFilters(BaseModel):
    """Optional search criteria; every given criterion must match."""

    name: str | None = None
    venue: str | None = None
    category: Category | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None
    price_min: Decimal | None = Field(default=None, ge=0)
    price_max: Decimal | None = Field(default=None, ge=0)


class AddSeatsRequest(BaseModel):
    seats: int


class BookingRequest(BaseModel):
    # Whole numbers only (1.5 or "two" fail validation); the >= 1 rule lives in the domain
    # so that it answers with a business message.
    tickets: int


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event: EventOut
    tickets: int
    total_price: Money
    booked_at: datetime
    status: str
