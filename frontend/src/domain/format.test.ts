import { describe, expect, it } from "vitest";
import { fromDateTimeInput, plural, toDateTimeInput } from "./format";

describe("datetime-local conversion", () => {
  it("shows a stored UTC time as local wall-clock time for the input", () => {
    const local = new Date(2027, 1, 1, 19, 30);

    expect(toDateTimeInput(local.toISOString())).toBe("2027-02-01T19:30");
  });

  it("turns the input value back into a UTC ISO timestamp", () => {
    expect(fromDateTimeInput("2027-02-01T19:30")).toBe(new Date(2027, 1, 1, 19, 30).toISOString());
  });

  it("round-trips", () => {
    expect(toDateTimeInput(fromDateTimeInput("2027-12-31T23:05"))).toBe("2027-12-31T23:05");
  });
});

describe("plural", () => {
  it("uses the singular for exactly one", () => {
    expect(plural(1, "ticket")).toBe("1 ticket");
  });

  it("uses the plural for zero and many", () => {
    expect(plural(0, "seat")).toBe("0 seats");
    expect(plural(250, "seat")).toBe("250 seats");
  });
});
