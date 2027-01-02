import type {
  GeocodingFeature,
  LocationResolution,
  Coordinates,
} from "../../../../src/feature/property/types/location.types";
import type { Env } from "../types/location.types";
import { normalizedPropertyLocationSchema } from "../../../../src/feature/property/schema/location.schema";
import { reverseGeocode, LocationProviderError } from "../../../../src/feature/property/api/photon.api";
import { validateOverpassUrl } from "./overpass.service";

const HIERARCHY_TIMEOUT_MS = 15_000;

export interface AdministrativeArea {
  id: number;
  name: string | null;
  adminLevel: string | null;
  place: string | null;
}

export interface LocationResolutionDiagnostic {
  stage:
    | "photon_started"
    | "photon_completed"
    | "photon_failed"
    | "overpass_started"
    | "overpass_retrieved"
    | "overpass_failed"
    | "canonical_area_selected"
    | "canonical_area_unresolved"
    | "normalized_schema_validated"
    | "normalized_schema_failed"
    | "resolution_unresolved";
  reason?: string;
  errorCode?: string;
  httpStatus?: number;
  boundaryCount?: number;
  cityAreaId?: number;
  validationIssues?: Array<{ path: string; code: string }>;
}

export type LocationResolutionObserver = (
  diagnostic: LocationResolutionDiagnostic,
) => void;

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
  if (matchingPlaceCityAreas.length > 1 || namedCityAreas.length > 1) {
    return { area: null, ambiguous: true };
  }
  if (matchingPlaceCityAreas.length === 1) {
    return { area: matchingPlaceCityAreas[0] ?? null, ambiguous: false };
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
  observe?: LocationResolutionObserver,
): Promise<LocationResolution> {
  observe?.({ stage: "photon_started" });
  let feature: GeocodingFeature | null;
  try {
    feature = await reverseGeocode(env, coordinates, signal);
  } catch (error: unknown) {
    observe?.({
      stage: "photon_failed",
      errorCode:
        error instanceof LocationProviderError
          ? `photon_http_${error.status}`
          : "photon_unexpected_error",
      ...(error instanceof LocationProviderError
        ? { httpStatus: error.status }
        : {}),
    });
    throw error;
  }
  observe?.({
    stage: "photon_completed",
    reason: feature ? "feature_found" : "no_result",
  });
  if (!feature) {
    observe?.({
      stage: "resolution_unresolved",
      reason: "no_reverse_geocode",
    });
    return {
      status: "unresolved",
      reason: "no_reverse_geocode",
      coordinates,
    };
  }
  if (feature.countryCode === null) {
    observe?.({
      stage: "resolution_unresolved",
      reason: "country_unconfirmed",
    });
    return {
      status: "unresolved",
      reason: "country_unconfirmed",
      coordinates,
    };
  }
  if (feature.countryCode !== "ET") {
    observe?.({
      stage: "resolution_unresolved",
      reason: "outside_ethiopia",
    });
    return {
      status: "unresolved",
      reason: "outside_ethiopia",
      coordinates,
    };
  }
  observe?.({ stage: "overpass_started" });
  let areas: AdministrativeArea[];
  try {
    areas = await getContainingAdministrativeAreas(env, coordinates, signal);
  } catch (error: unknown) {
    observe?.({
      stage: "overpass_failed",
      errorCode:
        error instanceof GeographicHierarchyError
          ? `overpass_http_${error.status}`
          : "overpass_unexpected_error",
      ...(error instanceof GeographicHierarchyError
        ? { httpStatus: error.status }
        : {}),
    });
    throw error;
  }
  observe?.({
    stage: "overpass_retrieved",
    boundaryCount: areas.length,
  });
  const cityResult = selectCanonicalCityArea(
    areas,
    feature.city,
  );
  if (!cityResult.area) {
    observe?.({
      stage: "canonical_area_unresolved",
      reason: cityResult.ambiguous
        ? "ambiguous_city_boundary"
        : "city_boundary_missing_or_not_a_city",
    });
    observe?.({
      stage: "resolution_unresolved",
      reason: cityResult.ambiguous
        ? "ambiguous_city_boundary"
        : "city_boundary_missing",
    });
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
  observe?.({
    stage: "canonical_area_selected",
    cityAreaId: area.id,
  });
  if (!city || !feature.country) {
    observe?.({
      stage: "resolution_unresolved",
      reason: city ? "country_name_missing" : "city_boundary_missing",
    });
    return {
      status: "unresolved",
      reason: city ? "country_name_missing" : "city_boundary_missing",
      coordinates,
    };
  }

  const resolvedLocation = {
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    address: buildAddress(feature, city),
    city,
    cityId: `osm:area:${area.id}`,
    neighborhood: feature.neighborhood ?? "",
    district: feature.district,
    region: feature.region,
    country: feature.country,
    countryCode: "ET" as const,
    geographicProvider: "openstreetmap" as const,
    cityAreaId: area.id,
    featureOsmType: feature.osmType,
    featureOsmId: feature.osmId,
  };
  const validatedLocation =
    normalizedPropertyLocationSchema.safeParse(resolvedLocation);
  if (!validatedLocation.success) {
    observe?.({
      stage: "normalized_schema_failed",
      errorCode: "normalized_location_schema_invalid",
      validationIssues: validatedLocation.error.issues.map((issue) => ({
        path: issue.path.join("."),
        code: issue.code,
      })),
    });
    observe?.({
      stage: "resolution_unresolved",
      reason: "normalized_location_invalid",
    });
    return {
      status: "unresolved",
      reason: "normalized_location_invalid",
      coordinates,
    };
  }

  observe?.({ stage: "normalized_schema_validated" });
  return {
    status: "resolved",
    location: validatedLocation.data,
  };
}

export function isLocationProviderError(
  error: unknown,
): error is LocationProviderError {
  return error instanceof LocationProviderError;
}
