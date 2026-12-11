import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Booking } from "../domain/types";
import { BookingRow } from "./BookingRow";

const now = new Date("2027-01-15T12:00:00Z");
const booking: Booking = {
  id: 7, tickets: 2, total_price: 999, booked_at: "2027-01-10T10:00:00Z", status: "confirmed",
  event: {
    id: 1, code: "ROCK", name: "Rock Night", venue: "Arena One", category: "concert",
    starts_at: "2027-02-01T19:30:00Z", ticket_price: 499.5, seats_available: 5,
  },
};

const renderRow = (overrides: Partial<Booking> = {}, onCancel = vi.fn()) =>
  render(<BookingRow booking={{ ...booking, ...overrides }} now={now} onCancel={onCancel} />);

describe("BookingRow", () => {
  it("shows the event, tickets, total and status", () => {
    renderRow();

    expect(screen.getByText("Rock Night")).toBeInTheDocument();
    expect(screen.getByText("2 tickets")).toBeInTheDocument();
    expect(screen.getByText("₹999.00")).toBeInTheDocument();
    expect(screen.getByText("confirmed")).toBeInTheDocument();
  });

  it("cancels a booking that can still be cancelled", async () => {
    const onCancel = vi.fn().mockResolvedValue(undefined);
    renderRow({}, onCancel);

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("has no Cancel button once cancelled", () => {
    renderRow({ status: "cancelled" });

    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
  });

  it("has no Cancel button once the event has started", () => {
    renderRow({ event: { ...booking.event, starts_at: "2027-01-15T11:00:00Z" } });

    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
  });

  it("shows the reason when the server refuses", async () => {
    renderRow({}, vi.fn().mockRejectedValue(new Error("This booking is already cancelled.")));

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("already cancelled");
  });
});
