/** One event in the catalogue, with a ticket picker and a Book button. */

import { useState } from "react";
import { CATEGORY_STOCK, formatPrice, formatTime, plural } from "../domain/format";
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
    <article className={`ticket stock flex text-ink ${CATEGORY_STOCK[event.category]}`}>
      <div className="min-w-0 flex-1 px-5 py-5 sm:px-7">
        <p className="text-sm font-semibold capitalize">{event.category}</p>
        <h3 className="mt-1 text-3xl leading-[0.95] font-extrabold tracking-tight [font-stretch:72%] sm:text-[2.6rem]">
          {event.name}
        </h3>
        <p className="mt-4 font-medium">{event.venue}</p>
        <p className="text-ink-soft">Starts {formatTime(event.starts_at)}</p>
        {error && (
          <p role="alert" className="mt-3 font-semibold text-stamp">
            {error}
          </p>
        )}
      </div>

      <div className="ticket-stub flex shrink-0 flex-col px-4 py-5">
        <p className="text-xs text-ink-soft">{event.code}</p>
        <p className="mt-1 text-2xl font-extrabold">{formatPrice(event.ticket_price)}</p>
        <p className="text-sm">{plural(event.seats_available, "seat")} left</p>
        <div className="mt-auto pt-4">
          {canBook && (
            <label className="mb-2 flex items-center justify-between gap-2 text-sm">
              Tickets
              <select
                className="rounded-md border-2 border-ink/40 bg-paper/70 px-1.5 py-1"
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
            className={
              reason
                ? "stamp w-full py-1.5 text-lg"
                : "w-full rounded-md bg-ink py-2 font-bold text-paper hover:bg-ink-soft disabled:opacity-60"
            }
          >
            {reason ?? (busy ? "Booking…" : "Book")}
          </button>
        </div>
      </div>
    </article>
  );
}
