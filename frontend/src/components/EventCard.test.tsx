import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { EventItem } from "../domain/types";
import { EventCard } from "./EventCard";

const now = new Date("2027-01-15T12:00:00Z");
const event: EventItem = {
  id: 1, code: "ROCK", name: "Rock Night", venue: "Arena One", category: "concert",
  starts_at: "2027-02-01T19:30:00Z", ticket_price: 499.5, seats_available: 5,
};

const renderCard = (overrides: Partial<EventItem> = {}, onBook = vi.fn()) =>
  render(<EventCard event={{ ...event, ...overrides }} now={now} onBook={onBook} />);

describe("EventCard", () => {
  it("shows the event and how many seats are left", () => {
    renderCard();

    expect(screen.getByRole("heading", { name: "Rock Night" })).toBeInTheDocument();
    expect(screen.getByText("Arena One")).toBeInTheDocument();
    expect(screen.getByText("5 seats left")).toBeInTheDocument();
  });

  it("books the chosen number of tickets", async () => {
    const onBook = vi.fn().mockResolvedValue(undefined);
    renderCard({}, onBook);

    await userEvent.selectOptions(screen.getByLabelText("Tickets"), "3");
    await userEvent.click(screen.getByRole("button", { name: "Book" }));

    expect(onBook).toHaveBeenCalledWith(3);
  });

  it("offers no more tickets than seats available", () => {
    renderCard({ seats_available: 2 });

    const options = screen.getAllByRole("option").map((o) => o.textContent);
    expect(options).toEqual(["1", "2"]);
  });

  it("disables booking when sold out", () => {
    renderCard({ seats_available: 0 });

    expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
  });

  it("disables booking once the event has started", () => {
    renderCard({ starts_at: "2027-01-15T11:00:00Z" });

    expect(screen.getByRole("button", { name: "Started" })).toBeDisabled();
  });

  it("shows the reason when the server refuses the booking", async () => {
    const onBook = vi.fn().mockRejectedValue(new Error("This event is sold out."));
    renderCard({}, onBook);

    await userEvent.click(screen.getByRole("button", { name: "Book" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("This event is sold out.");
  });
});
