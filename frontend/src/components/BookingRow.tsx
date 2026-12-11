/** One of the user's bookings, with Cancel while cancelling is still allowed. */

import { useState } from "react";
import { CATEGORY_STOCK, formatDateTime, formatPrice, plural } from "../domain/format";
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
    <li className={`flex text-ink ${cancelled ? "opacity-60" : ""}`}>
      <div
        aria-hidden="true"
        className={`stock flex w-24 shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-ink/45 py-4 sm:w-32 ${CATEGORY_STOCK[booking.event.category]}`}
      >
        <span className="text-5xl leading-none font-extrabold [font-stretch:62%]">{booking.tickets}</span>
        <span className="text-sm">{booking.tickets === 1 ? "ticket" : "tickets"}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-2 bg-paper px-5 py-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-xl font-extrabold [font-stretch:80%]">{booking.event.name}</h3>
          <p>{booking.event.venue}, {formatDateTime(booking.event.starts_at)}</p>
          <p className="text-sm text-ink-soft">
            <span>{plural(booking.tickets, "ticket")}</span>, booked {formatDateTime(booking.booked_at)}
          </p>
          {error && (
            <p role="alert" className="mt-2 font-semibold text-stamp">
              {error}
            </p>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-lg font-extrabold">{formatPrice(booking.total_price)}</p>
            <p className={cancelled ? "stamp mt-1 inline-block px-2 text-sm" : "text-sm text-ink-soft"}>{booking.status}</p>
          </div>
          {canCancel(booking, now) && (
            <button
              type="button"
              onClick={cancel}
              disabled={busy}
              className="rounded-md border-2 border-ink px-3 py-1.5 font-semibold hover:bg-counter disabled:opacity-50"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
