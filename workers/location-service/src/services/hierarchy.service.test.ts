import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  reverseGeocode: vi.fn(),
}));

vi.mock(
  "../../../../src/feature/property/api/photon.api",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../../../src/feature/property/api/photon.api")
      >();
    return {
      ...actual,
      reverseGeocode: mocks.reverseGeocode,
    };
  },
);

import {
  resolveLocationHierarchy,
  selectCanonicalCityArea,
} from "./hierarchy.service";
import type { LocationResolutionDiagnostic } from "./hierarchy.service";
import type { Env } from "../types/location.types";

const coordinates = { latitude: 7.05, longitude: 38.47 };
const env: Env = {
  OVERPASS_URL: "https://ethiopia.overpass.openplaceguide.org/api/interpreter",
  PHOTON_URL: "https://photon.example.test",
  ALLOWED_ORIGINS: "https://lokestays.example.test",
  FIREBASE_PROJECT_ID: "location-test",
  FIREBASE_SERVICE_ACCOUNT_EMAIL: "worker@example.test",
  FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY: "not-used",
};

function photonFeature(countryCode: string | null = "ET") {
  return {
    id: "osm:way:111",
    name: "Hawassa",
    city: "Hawassa",
    district: null,
    neighborhood: "Hawassa Town",
    region: "Sidama",
    country: countryCode === "ET" ? "Ethiopia" : "United States",
    countryCode,
    coordinates,
    osmType: "W" as const,
    osmId: null,
  };
}

function overpassResponse(areas: Array<{ id: number; name: string }>) {
  return new Response(
    JSON.stringify({
      elements: areas.map((area, index) => ({
        type: "area",
        id: area.id,
        tags: {
          boundary: "administrative",
          name: area.name,
          admin_level: index === 0 ? "4" : "6",
          place: index === 0 ? "city" : "town",
        },
      })),
    }),
    { status: 200 },
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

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

  it("does not treat a matching administrative zone as a city", () => {
    const result = selectCanonicalCityArea(
      [
        {
          id: 3_600_000_040,
          name: "Sidama",
          adminLevel: "4",
          place: null,
        },
      ],
      "Sidama",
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

  it("does not query administrative boundaries for locations outside Ethiopia", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    mocks.reverseGeocode.mockResolvedValue(photonFeature("US"));

    await expect(resolveLocationHierarchy(env, coordinates)).resolves.toEqual({
      status: "unresolved",
      reason: "outside_ethiopia",
      coordinates,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not resolve a location when Photon cannot confirm its country", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    mocks.reverseGeocode.mockResolvedValue(photonFeature(null));

    await expect(resolveLocationHierarchy(env, coordinates)).resolves.toEqual({
      status: "unresolved",
      reason: "country_unconfirmed",
      coordinates,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports an administrative-zone label as unresolved instead of a city", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            elements: [
              {
                type: "area",
                id: 3_600_000_040,
                tags: {
                  boundary: "administrative",
                  name: "Sidama",
                  admin_level: "4",
                },
              },
            ],
          }),
          { status: 200 },
        ),
      ),
    );
    mocks.reverseGeocode.mockResolvedValue({
      ...photonFeature(),
      city: "Sidama",
      region: "Sidama",
    });

    await expect(resolveLocationHierarchy(env, coordinates)).resolves.toEqual({
      status: "unresolved",
      reason: "city_boundary_missing",
      coordinates,
    });
  });

  it("preserves nullable OSM feature IDs without inventing replacements", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => overpassResponse([{ id: 3_600_000_020, name: "Hawassa" }])),
    );
    mocks.reverseGeocode.mockResolvedValue(photonFeature());

    const diagnostics: LocationResolutionDiagnostic[] = [];
    const result = await resolveLocationHierarchy(
      env,
      coordinates,
      undefined,
      (diagnostic) => diagnostics.push(diagnostic),
    );

    expect(result).toMatchObject({
      status: "resolved",
      location: {
        cityId: "osm:area:3600000020",
        featureOsmId: null,
      },
    });
    expect(diagnostics.map((diagnostic) => diagnostic.stage)).toEqual(
      expect.arrayContaining([
        "photon_completed",
        "overpass_retrieved",
        "canonical_area_selected",
        "normalized_schema_validated",
      ]),
    );
  });

  it("returns unresolved for ambiguous boundaries instead of guessing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        overpassResponse([
          { id: 3_600_000_020, name: "Hawassa" },
          { id: 3_600_000_030, name: "Hawassa" },
        ]),
      ),
    );
    mocks.reverseGeocode.mockResolvedValue(photonFeature());

    await expect(resolveLocationHierarchy(env, coordinates)).resolves.toEqual({
      status: "unresolved",
      reason: "ambiguous_city_boundary",
      coordinates,
    });
  });
});
