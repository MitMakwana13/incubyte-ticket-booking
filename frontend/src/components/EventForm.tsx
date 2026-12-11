/** Create or edit an event. Seats are set at creation; afterwards use "Add seats". */

import { useState, type FormEvent } from "react";
import type { EventInput } from "../api/endpoints";
import { fromDateTimeInput, toDateTimeInput } from "../domain/format";
import type { Category, EventItem } from "../domain/types";

interface Props {
  initial?: EventItem;
  onSubmit: (input: EventInput) => Promise<void>;
  onClose: () => void;
}

const field = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";

export function EventForm({ initial, onSubmit, onClose }: Props) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [venue, setVenue] = useState(initial?.venue ?? "");
  const [category, setCategory] = useState<Category>(initial?.category ?? "concert");
  const [startsAt, setStartsAt] = useState(initial ? toDateTimeInput(initial.starts_at) : "");
  const [price, setPrice] = useState(String(initial?.ticket_price ?? ""));
  const [seats, setSeats] = useState("100");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await onSubmit({
        code, name, venue, category,
        starts_at: fromDateTimeInput(startsAt),
        ticket_price: Number(price),
        seats_available: Number(seats),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Saving failed.");
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl bg-white p-6 shadow-lg ring-1 ring-slate-100 sm:grid-cols-2">
      <h2 className="text-lg font-bold text-slate-900 sm:col-span-2">
        {initial ? `Edit ${initial.name}` : "New event"}
      </h2>
      <label className="text-sm font-medium text-slate-700">Code
        <input className={field} required value={code} onChange={(e) => setCode(e.target.value)} />
      </label>
      <label className="text-sm font-medium text-slate-700">Name
        <input className={field} required value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="text-sm font-medium text-slate-700">Venue
        <input className={field} required value={venue} onChange={(e) => setVenue(e.target.value)} />
      </label>
      <label className="text-sm font-medium text-slate-700">Category
        <select className={field} value={category} onChange={(e) => setCategory(e.target.value as Category)}>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>
      </label>
      <label className="text-sm font-medium text-slate-700">Date and time
        <input className={field} type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
      </label>
      <label className="text-sm font-medium text-slate-700">Ticket price (₹)
        <input className={field} type="number" min={0} step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      {!initial && (
        <label className="text-sm font-medium text-slate-700">Seats
          <input className={field} type="number" min={0} step={1} required value={seats} onChange={(e) => setSeats(e.target.value)} />
        </label>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-2">{error}</p>
      )}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">Close</button>
        <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          {initial ? "Save changes" : "Create event"}
        </button>
      </div>
    </form>
  );
}
