/** Admin console: create, edit and delete events, and add seats. */

import { useCallback, useEffect, useState } from "react";
import * as api from "../api/endpoints";
import { useAuth } from "../auth/AuthContext";
import { EventForm } from "../components/EventForm";
import { formatDateTime, formatPrice } from "../domain/format";
import type { EventItem } from "../domain/types";

type Editing = { mode: "new" } | { mode: "edit"; event: EventItem } | null;

export function AdminPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [editing, setEditing] = useState<Editing>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setEvents(await api.searchEvents(token));
  }, [token]);

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [load]);

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    }
  }

  function remove(event: EventItem) {
    if (window.confirm(`Delete ${event.name}? Its bookings are deleted too.`)) {
      run(() => api.deleteEvent(token, event.id));
    }
  }

  function addSeats(event: EventItem) {
    const answer = window.prompt(`How many seats to add to ${event.name}?`, "50");
    if (answer !== null) run(() => api.addSeats(token, event.id, Number(answer)));
  }

  async function save(input: api.EventInput) {
    if (editing?.mode === "edit") {
      // Seats are not editable here: they change only through bookings and "Add seats".
      const { code, name, venue, category, starts_at, ticket_price } = input;
      const details = { code, name, venue, category, starts_at, ticket_price };
      await api.updateEvent(token, editing.event.id, details);
    } else {
      await api.createEvent(token, input);
    }
    await load();
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Manage events</h1>
        <button
          type="button"
          onClick={() => setEditing({ mode: "new" })}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + New event
        </button>
      </header>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {editing && (
        <EventForm
          key={editing.mode === "edit" ? editing.event.id : "new"}
          initial={editing.mode === "edit" ? editing.event : undefined}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Event</th>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Seats</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {events.map((event) => (
              <tr key={event.id}>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">{event.name}</div>
                  <div className="text-xs text-slate-500">{event.code} · {event.venue}</div>
                </td>
                <td className="px-4 py-3 text-slate-600">{formatDateTime(event.starts_at)}</td>
                <td className="px-4 py-3">{formatPrice(event.ticket_price)}</td>
                <td className="px-4 py-3">{event.seats_available}</td>
                <td className="space-x-2 whitespace-nowrap px-4 py-3 text-right">
                  <button type="button" className="text-indigo-600 hover:underline" onClick={() => setEditing({ mode: "edit", event })}>Edit</button>
                  <button type="button" className="text-emerald-700 hover:underline" onClick={() => addSeats(event)}>Add seats</button>
                  <button type="button" className="text-rose-600 hover:underline" onClick={() => remove(event)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {events.length === 0 && <p className="p-6 text-center text-slate-500">No upcoming events yet.</p>}
      </div>
    </section>
  );
}
