import { describe, expect, it } from "vitest";
import { canonicalizeDestination } from "./destination.utils";
describe("canonicalizeDestination", () => {
  it("normalizes whitespace without applying hardcoded city aliases", () => {
    expect(canonicalizeDestination("  New   City ")).toBe("New City");
    expect(canonicalizeDestination("hawasa town")).toBe(
      "hawasa town",
    );
  });
  it("returns undefined for empty locations", () => {
    expect(canonicalizeDestination("  ")).toBeUndefined();
  });
});