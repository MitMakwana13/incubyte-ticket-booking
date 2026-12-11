/** Converts the search form's raw values into query parameters the API understands. */

import type { EventFilters } from "../api/endpoints";

function localDayBoundary(day: string, end: boolean): string {
  const [year, month, date] = day.split("-").map(Number);
  const boundary = end
    ? new Date(year, month - 1, date, 23, 59, 59, 999)
    : new Date(year, month - 1, date, 0, 0, 0, 0);
  return boundary.toISOString();
}

export function toApiFilters(form: EventFilters): EventFilters {
  const result: EventFilters = {};
  for (const [key, raw] of Object.entries(form) as [keyof EventFilters, string | undefined][]) {
    const value = raw?.trim();
    if (!value) continue;
    if (key === "date_from") result[key] = localDayBoundary(value, false);
    else if (key === "date_to") result[key] = localDayBoundary(value, true);
    else result[key] = value;
  }
  return result;
}
