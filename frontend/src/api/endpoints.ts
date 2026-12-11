/** One typed function per backend endpoint. */

import type { Booking, EventItem, User } from "../domain/types";
import { request } from "./client";

export type EventInput = Omit<EventItem, "id">;
export type EventFilters = Partial<Record<
  "name" | "venue" | "category" | "date_from" | "date_to" | "price_min" | "price_max", string
>>;
type Token = string | null;

export const register = (email: string, password: string) =>
  request<User>("/api/auth/register", { method: "POST", body: { email, password } });

export const login = (email: string, password: string) =>
  request<{ access_token: string; user: User }>("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });

export function searchEvents(token: Token, filters: EventFilters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== ""),
  ).toString();
  return request<EventItem[]>(query ? `/api/events/search?${query}` : "/api/events", { token });
}

export const createEvent = (token: Token, event: EventInput) =>
  request<EventItem>("/api/events", { method: "POST", body: event, token });

export const updateEvent = (token: Token, id: number, details: Omit<EventInput, "seats_available">) =>
  request<EventItem>(`/api/events/${id}`, { method: "PUT", body: details, token });

export const deleteEvent = (token: Token, id: number) =>
  request<null>(`/api/events/${id}`, { method: "DELETE", token });

export const addSeats = (token: Token, id: number, seats: number) =>
  request<EventItem>(`/api/events/${id}/add-seats`, { method: "POST", body: { seats }, token });

export const bookTickets = (token: Token, id: number, tickets: number) =>
  request<Booking>(`/api/events/${id}/book`, { method: "POST", body: { tickets }, token });

export const myBookings = (token: Token) => request<Booking[]>("/api/bookings/me", { token });

export const cancelBooking = (token: Token, id: number) =>
  request<Booking>(`/api/bookings/${id}/cancel`, { method: "POST", token });
