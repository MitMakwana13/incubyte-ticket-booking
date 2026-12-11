import { describe, expect, it } from "vitest";
import { toApiFilters } from "./filters";

describe("toApiFilters", () => {
  it("drops blank fields and trims text", () => {
    expect(toApiFilters({ name: "  jazz ", venue: "", category: "" })).toEqual({ name: "jazz" });
  });

  it("widens a date range to whole local days", () => {
    const result = toApiFilters({ date_from: "2027-02-01", date_to: "2027-02-03" });

    expect(result.date_from).toBe(new Date(2027, 1, 1, 0, 0, 0, 0).toISOString());
    expect(result.date_to).toBe(new Date(2027, 1, 3, 23, 59, 59, 999).toISOString());
  });

  it("passes prices through unchanged", () => {
    expect(toApiFilters({ price_min: "100", price_max: "500" })).toEqual({ price_min: "100", price_max: "500" });
  });
});
