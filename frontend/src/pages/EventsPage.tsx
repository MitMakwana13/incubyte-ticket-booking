/** Dashboard: upcoming events, search, and booking. */

import { useCallback, useEffect, useState } from "react";
import * as api from "../api/endpoints";
import { useAuth } from "../auth/AuthContext";
import { EventCard } from "../components/EventCard";
import { SearchBar } from "../components/SearchBar";
import type { EventItem } from "../domain/types";
import { useNow } from "../hooks/useNow";
import { plural } from "../domain/format";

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
    setNotice(`Booked ${plural(booking.tickets, "ticket")} for ${event.name}. Enjoy the show!`);
    await load();
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Upcoming events</h1>
        <p className="text-slate-500">Find something worth leaving the house for.</p>
      </header>
      <SearchBar onSearch={setFilters} />
      {notice && (
        <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
      )}
      {events === null ? (
        <p className="text-slate-500">Loading events…</p>
      ) : events.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          No upcoming events match your search.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} now={now} onBook={(n) => book(event, n)} />
          ))}
        </div>
      )}
    </section>
  );
}
