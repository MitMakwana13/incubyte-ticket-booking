/** Dashboard: upcoming events, search, and booking. */

import { useCallback, useEffect, useState } from "react";
import * as api from "../api/endpoints";
import { useAuth } from "../auth/AuthContext";
import { EventCard } from "../components/EventCard";
import { SearchBar } from "../components/SearchBar";
import type { EventItem } from "../domain/types";
import { useNow } from "../hooks/useNow";
import { plural } from "../domain/format";
import { DayGutter } from "../components/DayGutter";

export function EventsPage() {
  const { token } = useAuth();
  const now = useNow();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [filters, setFilters] = useState<api.EventFilters>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setEvents(await api.searchEvents(token, filters));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load events.");
    }
  }, [token, filters]);

  useEffect(() => {
    load();
  }, [load]);

  async function book(event: EventItem, tickets: number) {
    const booking = await api.bookTickets(token, event.id, tickets);
    setNotice(`Booked ${plural(booking.tickets, "ticket")} for ${event.name}.`);
    await load();
  }

  return (
    <section>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h1 className="text-5xl font-extrabold tracking-tight [font-stretch:70%] sm:text-6xl">What&apos;s on</h1>
        {events && <p className="pb-2 text-ink-soft">{plural(events.length, "upcoming event")}</p>}
      </header>
      <div className="mt-6">
        <SearchBar onSearch={setFilters} />
      </div>
      {notice && (
        <p role="status" className="mt-6 border-l-4 border-ink bg-paper px-4 py-3 font-medium">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-6 border-l-4 border-stamp bg-paper px-4 py-3 font-medium text-stamp">
          {error}
        </p>
      )}
      {events === null ? (
        <p className="mt-10 text-ink-soft">Loading events…</p>
      ) : events.length === 0 ? (
        <p className="mt-10 max-w-md text-lg">
          Nothing matches those filters. Clear them to see every upcoming event.
        </p>
      ) : (
        <ol className="mt-10 space-y-5">
          {events.map((event, index) => (
            <li key={event.id} className="grid gap-2 sm:grid-cols-[7rem_1fr] sm:gap-6">
              <DayGutter iso={event.starts_at} previousIso={events[index - 1]?.starts_at} />
              <EventCard event={event} now={now} onBook={(n) => book(event, n)} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
