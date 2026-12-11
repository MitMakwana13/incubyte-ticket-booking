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
    <section className="space-y-8">
      <h1 className="text-5xl font-extrabold tracking-tight [font-stretch:70%] sm:text-6xl">My bookings</h1>
      {error && <p role="alert" className="rounded-md border-l-4 border-stamp bg-paper px-4 py-3 font-medium text-stamp">{error}</p>}
      {bookings === null ? (
        <p className="text-ink-soft">Loading…</p>
      ) : bookings.length === 0 ? (
        <p className=" border border-dashed border-rule p-10 text-center text-ink-soft">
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
