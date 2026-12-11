import { describe, expect, it } from "vitest";
import { bookingAvailability, canCancel } from "./rules";
import type { Booking, EventItem } from "./types";

const now = new Date("2027-01-15T12:00:00Z");
const event: EventItem = {
  id: 1, code: "ROCK", name: "Rock Night", venue: "Arena", category: "concert",
  starts_at: "2027-02-01T19:30:00Z", ticket_price: 499.5, seats_available: 5,
};

describe("bookingAvailability", () => {
  it("allows booking an upcoming event with seats", () => {
    expect(bookingAvailability(event, now)).toEqual({ canBook: true, reason: null });
  });

  it("blocks a sold-out event", () => {
    expect(bookingAvailability({ ...event, seats_available: 0 }, now)).toEqual({
      canBook: false, reason: "Sold out",
    });
  });

  it("blocks an event that has started, even with seats left", () => {
    const started = { ...event, starts_at: "2027-01-15T12:00:00Z" };
    expect(bookingAvailability(started, now)).toEqual({ canBook: false, reason: "Started" });
  });
});

describe("canCancel", () => {
  const booking: Booking = {
    id: 7, event, tickets: 2, total_price: 999, booked_at: "2027-01-10T10:00:00Z",
    status: "confirmed",
  };

  it("allows cancelling a confirmed booking before the event", () => {
    expect(canCancel(booking, now)).toBe(true);
  });

  it("refuses an already cancelled booking", () => {
    expect(canCancel({ ...booking, status: "cancelled" }, now)).toBe(false);
  });

  it("refuses once the event has started", () => {
    expect(canCancel(booking, new Date("2027-02-01T19:30:00Z"))).toBe(false);
  });
});
