/** The logged-in user's bookings, newest first, with Cancel where allowed. */

import { useCallback, useEffect, useState } from "react";
import * as api from "../api/endpoints";
import { useAuth } from "../auth/AuthContext";
import { BookingRow } from "../components/BookingRow";
import type { Booking } from "../domain/types";
import { useNow } from "../hooks/useNow";

export function MyBookingsPage() {
  const { token } = useAuth();
  const now = useNow();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setBookings(await api.myBookings(token));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load bookings.");
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function cancel(booking: Booking) {
    await api.cancelBooking(token, booking.id);
    await load();
  }

  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My bookings</h1>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {bookings === null ? (
        <p className="text-slate-500">Loading…</p>
      ) : bookings.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          No bookings yet. Your next night out is one click away.
        </p>
      ) : (
        <ul className="space-y-4">
          {bookings.map((b) => (
            <BookingRow key={b.id} booking={b} now={now} onCancel={() => cancel(b)} />
          ))}
        </ul>
      )}
    </section>
  );
}
