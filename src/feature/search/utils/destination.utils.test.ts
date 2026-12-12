import { describe, expect, it } from "vitest";

import {
  canonicalizeDestination,
  getDestinationCityNames,
} from "./destination.utils";

describe("canonicalizeDestination", () => {
  it("matches known destinations regardless of case and extra spaces", () => {
    expect(canonicalizeDestination("  arba   minch ")).toBe("Arba Minch");
  });

  it("preserves normalized unknown destinations", () => {
    expect(canonicalizeDestination("  New   City ")).toBe("New City");
  });

  it("matches the city names used by Hawassa listings", () => {
    expect(getDestinationCityNames("Hawassa")).toEqual([
      "Hawassa",
      "Hawasa",
      "Hawasa Town",
    ]);
    expect(canonicalizeDestination("Hawasa Town")).toBe("Hawassa");
  });

  it("normalizes case and the common Addis Ketema spelling", () => {
    expect(canonicalizeDestination("sebeta")).toBe("Sebeta");
    expect(canonicalizeDestination("addis ketama")).toBe("Addis Ketema");
  });
});
