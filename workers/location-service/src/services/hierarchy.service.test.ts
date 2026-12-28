import { describe, expect, it } from "vitest";
import { selectCanonicalCityArea } from "./hierarchy.service";

describe("selectCanonicalCityArea", () => {
  it("uses the containing parent city boundary instead of a district", () => {
    const result = selectCanonicalCityArea(
      [
        {
          id: 3_600_000_010,
          name: "Addis Ketema",
          adminLevel: "8",
          place: null,
        },
        {
          id: 3_600_000_020,
          name: "Addis Ababa",
          adminLevel: "4",
          place: "city",
        },
      ],
      "Addis Ababa",
    );

    expect(result).toEqual({
      area: {
        id: 3_600_000_020,
        name: "Addis Ababa",
        adminLevel: "4",
        place: "city",
      },
      ambiguous: false,
    });
  });

  it("does not promote a district when there is no matching city boundary", () => {
    const result = selectCanonicalCityArea(
      [
        {
          id: 3_600_000_010,
          name: "Addis Ketema",
          adminLevel: "8",
          place: null,
        },
      ],
      "Addis Ababa",
    );

    expect(result).toEqual({ area: null, ambiguous: false });
  });

  it("returns unresolved when multiple city boundaries match", () => {
    const result = selectCanonicalCityArea(
      [
        {
          id: 3_600_000_020,
          name: "Hawassa",
          adminLevel: "4",
          place: "city",
        },
        {
          id: 3_600_000_030,
          name: "Hawassa",
          adminLevel: "6",
          place: null,
        },
      ],
      "Hawassa",
    );

    expect(result).toEqual({ area: null, ambiguous: true });
  });
});
