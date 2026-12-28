import type {
  GeocodingFeature,
  LocationResolution,
  Coordinates,
} from "../../../../src/feature/property/types/location.types";
import type { Env } from "../types/location.types";
import { reverseGeocode, LocationProviderError } from "../../../../src/feature/property/api/photon.api";
import { validateOverpassUrl } from "./overpass.service";

const HIERARCHY_TIMEOUT_MS = 15_000;

export interface AdministrativeArea {
  id: number;
  name: string | null;
  adminLevel: string | null;
  place: string | null;
}

export class GeographicHierarchyError extends Error {
  public readonly status: number;

  constructor(
    message: string,
    status: number,
  ) {
    super(message);
    this.name = "GeographicHierarchyError";
    this.status = status;
  }
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function parseAdministrativeAreas(
  value: unknown,
): AdministrativeArea[] {
  if (!isRecord(value) || !Array.isArray(value.elements)) {
    throw new GeographicHierarchyError(
      "OpenStreetMap returned an invalid boundary response.",
      502,
    );
  }

  const areas: AdministrativeArea[] = [];
  for (const element of value.elements) {
    if (!isRecord(element)) {
      throw new GeographicHierarchyError(
        "OpenStreetMap returned an invalid boundary element.",
        502,
      );
    }
    if (element.type !== "area") {
      continue;
    }
    if (
      typeof element.id !== "number" ||
      !Number.isSafeInteger(element.id) ||
      element.id <= 0 ||
      !isRecord(element.tags) ||
      !Object.values(element.tags).every(
        (tag) => typeof tag === "string",
      )
    ) {
      throw new GeographicHierarchyError(
        "OpenStreetMap returned invalid boundary metadata.",
        502,
      );
    }

    const tags = element.tags;
    if (tags.boundary !== "administrative") {
      continue;
    }
    areas.push({
      id: element.id,
      name:
        typeof tags.name === "string" && tags.name.trim()
          ? tags.name.trim()
          : null,
      adminLevel:
        typeof tags.admin_level === "string" &&
        /^\d+$/.test(tags.admin_level)
          ? tags.admin_level
          : null,
      place:
        typeof tags.place === "string"
          ? tags.place.trim().toLocaleLowerCase()
          : null,
    });
  }
  return areas;
}

export function selectCanonicalCityArea(
  areas: readonly AdministrativeArea[],
  geocodedCity: string | null,
): { area: AdministrativeArea | null; ambiguous: boolean } {
  const administrativeAreas = areas.filter(
    (area) => area.name !== null && area.adminLevel !== null,
  );
  const namedCityAreas = geocodedCity
    ? administrativeAreas.filter(
        (area) =>
          area.name !== null &&
          normalizeName(area.name) === normalizeName(geocodedCity),
      )
    : [];
  const placeCityAreas = administrativeAreas.filter(
    (area) => area.place === "city" || area.place === "town",
  );

  const matchingPlaceCityAreas = namedCityAreas.filter(
    (area) => area.place === "city" || area.place === "town",
  );
  if (matchingPlaceCityAreas.length === 1) {
    return { area: matchingPlaceCityAreas[0] ?? null, ambiguous: false };
  }
  if (matchingPlaceCityAreas.length > 1 || namedCityAreas.length > 1) {
    return { area: null, ambiguous: true };
  }
  if (namedCityAreas.length === 1) {
    return { area: namedCityAreas[0] ?? null, ambiguous: false };
  }
  if (!geocodedCity && placeCityAreas.length === 1) {
    return { area: placeCityAreas[0] ?? null, ambiguous: false };
  }
  if (!geocodedCity && placeCityAreas.length > 1) {
    return { area: null, ambiguous: true };
  }
  return { area: null, ambiguous: false };
}

async function getContainingAdministrativeAreas(
  env: Env,
  coordinates: Coordinates,
  signal?: AbortSignal,
): Promise<AdministrativeArea[]> {
  const url = validateOverpassUrl(env.OVERPASS_URL);
  const query = [
    "[out:json][timeout:15];",
    `is_in(${coordinates.latitude},${coordinates.longitude})->.containing;`,
    'area.containing["boundary"="administrative"];',
    "out tags;",
  ].join("\n");
  let response: Response;
  try {
    const timeoutSignal = AbortSignal.timeout(HIERARCHY_TIMEOUT_MS);
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({ data: query }),
      signal: signal
        ? AbortSignal.any([signal, timeoutSignal])
        : timeoutSignal,
    });
  } catch (error: unknown) {
    if (signal?.aborted) {
      throw error;
    }
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new GeographicHierarchyError(
        "Administrative boundary lookup timed out.",
        504,
      );
    }
    throw new GeographicHierarchyError(
      "Unable to reach the OpenStreetMap boundary service.",
      503,
    );
  }
  if (response.status === 429) {
    throw new GeographicHierarchyError(
      "OpenStreetMap is throttling boundary requests.",
      429,
    );
  }
  if (!response.ok) {
    throw new GeographicHierarchyError(
      `OpenStreetMap returned HTTP ${response.status}.`,
      502,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new GeographicHierarchyError(
      "OpenStreetMap returned invalid boundary JSON.",
      502,
    );
  }
  return parseAdministrativeAreas(payload);
}

function buildAddress(
  feature: GeocodingFeature,
  city: string,
): string {
  const parts = [
    feature.neighborhood,
    feature.district,
    city,
    feature.country,
  ].filter(
    (value): value is string =>
      typeof value === "string" && value.trim().length > 0,
  );
  return [...new Set(parts)].join(", ");
}

export async function resolveLocationHierarchy(
  env: Env,
  coordinates: Coordinates,
  signal?: AbortSignal,
): Promise<LocationResolution> {
  const feature = await reverseGeocode(env, coordinates, signal);
  if (!feature) {
    return {
      status: "unresolved",
      reason: "no_reverse_geocode",
      coordinates,
    };
  }
  if (feature.countryCode !== "ET") {
    return {
      status: "unresolved",
      reason: "outside_ethiopia",
      coordinates,
    };
  }

  const areas = await getContainingAdministrativeAreas(
    env,
    coordinates,
    signal,
  );
  const cityResult = selectCanonicalCityArea(
    areas,
    feature.city,
  );
  if (!cityResult.area) {
    return {
      status: "unresolved",
      reason: cityResult.ambiguous
        ? "ambiguous_city_boundary"
        : "city_boundary_missing",
      coordinates,
    };
  }

  const area = cityResult.area;
  const city = area.name;
  if (!city || !feature.country) {
    return {
      status: "unresolved",
      reason: "city_boundary_missing",
      coordinates,
    };
  }

  return {
    status: "resolved",
    location: {
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      address: buildAddress(feature, city),
      city,
      cityId: `osm:area:${area.id}`,
      neighborhood: feature.neighborhood ?? "",
      district: feature.district,
      region: feature.region,
      country: feature.country,
      countryCode: "ET",
      geographicProvider: "openstreetmap",
      cityAreaId: area.id,
      featureOsmType: feature.osmType,
      featureOsmId: feature.osmId,
    },
  };
}

export function isLocationProviderError(
  error: unknown,
): error is LocationProviderError {
  return error instanceof LocationProviderError;
}
