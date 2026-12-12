import { describe, expect, it } from "vitest";

import { buildSearchUrl } from "./search.utils";

describe("buildSearchUrl", () => {
  it("builds the Explore URL with destination, dates, guests, and pets", () => {
    const url = buildSearchUrl({
      location: "Addis Ababa",
      dates: {
        from: new Date(2027, 0, 5),
        to: new Date(2027, 0, 6),
      },
      guests: {
        adults: 2,
        children: 1,
        infants: 1,
        pets: 1,
      },
    });

    expect(url).toBe(
      "/explore?destination=Addis+Ababa&checkIn=2027-01-05&checkOut=2027-01-06&adults=2&children=1&infants=1&pets=1",
    );
  });
});
