/** One of the user's bookings, with Cancel while cancelling is still allowed. */

import { useState } from "react";
import { formatDateTime, formatPrice, plural } from "../domain/format";
import { canCancel } from "../domain/rules";
import type { Booking } from "../domain/types";

interface Props {
  booking: Booking;
  now: Date;
  onCancel: () => Promise<void>;
}

export function BookingRow({ booking, now, onCancel }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancelled = booking.status === "cancelled";

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      await onCancel();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancelling failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={`rounded-2xl border bg-white p-5 shadow-sm ${cancelled ? "border-slate-200 opacity-70" : "border-slate-200"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">{booking.event.name}</h3>
          <p className="text-sm text-slate-600">
            {booking.event.venue} · {formatDateTime(booking.event.starts_at)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Booked {formatDateTime(booking.booked_at)}</p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cancelled ? "bg-slate-100 text-slate-600" : "bg-emerald-100 text-emerald-800"}`}
        >
          {booking.status}
        </span>
      </div>
      <div className="mt-4 flex items-center gap-4 text-sm">
        <span className="text-slate-600">{plural(booking.tickets, "ticket")}</span>
        <span className="font-bold text-slate-900">{formatPrice(booking.total_price)}</span>
        {canCancel(booking, now) && (
          <button
            type="button"
            onClick={cancel}
            disabled={busy}
            className="ml-auto rounded-lg border border-rose-300 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
          >
            Cancel
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}
    </li>
  );
}
