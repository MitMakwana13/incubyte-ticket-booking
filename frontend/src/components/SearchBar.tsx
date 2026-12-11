/** Search and filter controls for the events dashboard. */

import { useState, type FormEvent } from "react";
import type { EventFilters } from "../api/endpoints";
import { toApiFilters } from "../domain/filters";

const EMPTY: EventFilters = {};
const field = "w-full rounded-md border-2 border-rule bg-paper px-3 py-2 text-sm placeholder:text-ink-soft focus:border-ink focus:outline-none";

export function SearchBar({ onSearch }: { onSearch: (filters: EventFilters) => void }) {
  const [filters, setFilters] = useState<EventFilters>(EMPTY);
  const [expanded, setExpanded] = useState(false);
  const set = (key: keyof EventFilters) => (e: { target: { value: string } }) =>
    setFilters((current) => ({ ...current, [key]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    onSearch(toApiFilters(filters));
  }

  function reset() {
    setFilters(EMPTY);
    onSearch(EMPTY);
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <input className={field} placeholder="Event name" aria-label="Name" value={filters.name ?? ""} onChange={set("name")} />
      <input className={field} placeholder="Venue or city" aria-label="Venue" value={filters.venue ?? ""} onChange={set("venue")} />
      <select className={field} aria-label="Category" value={filters.category ?? ""} onChange={set("category")}>
        <option value="">All categories</option>
        <option value="concert">Concert</option>
        <option value="conference">Conference</option>
        <option value="sports">Sports</option>
        <option value="theatre">Theatre</option>
      </select>
      {/* Price and date filters fold away on small screens. */}
      <div className={expanded ? "contents" : "hidden lg:contents"}>
      <div className="flex gap-2">
        <input className={field} type="number" min={0} placeholder="Min ₹" aria-label="Minimum price" value={filters.price_min ?? ""} onChange={set("price_min")} />
        <input className={field} type="number" min={0} placeholder="Max ₹" aria-label="Maximum price" value={filters.price_max ?? ""} onChange={set("price_max")} />
      </div>
      <label className="text-xs text-ink-soft">
        From
        <input className={field} type="date" value={filters.date_from ?? ""} onChange={set("date_from")} />
      </label>
      <label className="text-xs text-ink-soft">
        To
        <input className={field} type="date" value={filters.date_to ?? ""} onChange={set("date_to")} />
      </label>
      </div>
      <div className="flex items-end gap-2 lg:col-span-2">
        <button type="submit" className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-ink-soft">
          Search
        </button>
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
          className="px-2 py-2 text-sm font-semibold text-ink-soft underline-offset-4 hover:text-ink hover:underline lg:hidden"
        >
          {expanded ? "Fewer filters" : "More filters"}
        </button>
        <button type="button" onClick={reset} className="px-2 py-2 text-sm font-semibold text-ink-soft underline-offset-4 hover:text-ink hover:underline">
          Clear
        </button>
      </div>
    </form>
  );
}
