import { describe, expect, it } from "vitest";

import { searchSchema } from "./searchSchema";

describe("searchSchema", () => {
  it("accepts valid calendar dates", () => {
    const result = searchSchema.safeParse({
      checkIn: "2026-12-12",
      checkOut: "2026-12-13",
      adults: 1,
      children: 0,
      infants: 0,
    });

    expect(result.success).toBe(true);
  });

  it("rejects impossible calendar dates", () => {
    const result = searchSchema.safeParse({
      checkIn: "2026-02-30",
      adults: 1,
      children: 0,
      infants: 0,
    });

    expect(result.success).toBe(false);
  });
});
