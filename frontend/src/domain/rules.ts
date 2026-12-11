/** UI-side copies of the booking rules, so buttons match what the API will accept. */

import type { Booking, EventItem } from "./types";

export interface Availability {
  canBook: boolean;
  reason: "Sold out" | "Started" | null;
}

const hasStarted = (event: EventItem, now: Date) => new Date(event.starts_at) <= now;

export function bookingAvailability(event: EventItem, now: Date): Availability {
  if (hasStarted(event, now)) return { canBook: false, reason: "Started" };
  if (event.seats_available === 0) return { canBook: false, reason: "Sold out" };
  return { canBook: true, reason: null };
}

export function canCancel(booking: Booking, now: Date): boolean {
  return booking.status === "confirmed" && !hasStarted(booking.event, now);
}
