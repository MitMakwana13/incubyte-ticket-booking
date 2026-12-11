/** One event in the catalogue, with a ticket picker and a Book button. */

import { useState } from "react";
import { CATEGORY_STYLES, formatDateTime, formatPrice, plural } from "../domain/format";
import { bookingAvailability } from "../domain/rules";
import type { EventItem } from "../domain/types";

const MAX_PER_BOOKING = 10;

interface Props {
  event: EventItem;
  now: Date;
  onBook: (tickets: number) => Promise<void>;
}

export function EventCard({ event, now, onBook }: Props) {
  const [tickets, setTickets] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { canBook, reason } = bookingAvailability(event, now);
  const choices = Math.min(event.seats_available, MAX_PER_BOOKING);

  async function book() {
    setBusy(true);
    setError(null);
    try {
      await onBook(tickets);
      setTickets(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${CATEGORY_STYLES[event.category]}`}>
          {event.category}
        </span>
        <span className="font-mono text-xs text-slate-400">{event.code}</span>
      </div>
      <h3 className="mt-3 text-lg font-bold text-slate-900">{event.name}</h3>
      <p className="text-sm text-slate-600">{event.venue}</p>
      <p className="mt-1 text-sm text-slate-500">{formatDateTime(event.starts_at)}</p>

      <div className="mt-4 flex items-end justify-between">
        <span className="text-xl font-extrabold text-indigo-600">{formatPrice(event.ticket_price)}</span>
        <span className={`text-sm ${event.seats_available === 0 ? "text-rose-600" : "text-slate-600"}`}>
          {plural(event.seats_available, "seat")} left
        </span>
      </div>

      <div className="mt-4 flex items-center gap-2">
        {canBook && (
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Tickets
            <select
              className="rounded-lg border border-slate-300 px-2 py-1.5"
              value={tickets}
              onChange={(e) => setTickets(Number(e.target.value))}
            >
              {Array.from({ length: choices }, (_, i) => i + 1).map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        )}
        <button
          type="button"
          disabled={!canBook || busy}
          onClick={book}
          className="ml-auto rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {reason ?? (busy ? "Booking…" : "Book")}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}
    </article>
  );
}
