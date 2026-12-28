import { z } from "zod";
import { auth } from "@/lib/firebase/auth";
import type {
  GeocodingFeature,
  GeocodingResponse,
  GeocodingRequest,
  LocationResolution,
  NormalizedPropertyLocation,
  ReverseGeocodingRequest,
} from "../types/location.types";

const API_BASE_URL =
  import.meta.env.VITE_LOCATION_API_URL;
const REQUEST_TIMEOUT_MS = 8_000;
const coordinatesSchema = z.object({
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
});
const geocodingFeatureSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  city: z.string().nullable(),
  district: z.string().nullable(),
  neighborhood: z.string().nullable(),
  region: z.string().nullable(),
  country: z.string().nullable(),
  countryCode: z.string().nullable(),
  coordinates: coordinatesSchema,
  osmType: z.enum(["N", "W", "R"]).nullable(),
  osmId: z.number().int().positive().nullable(),
});
const normalizedPropertyLocationSchema = z.object({
  ...coordinatesSchema.shape,
  address: z.string().min(1),
  city: z.string().trim().min(1),
  cityId: z.string().regex(/^osm:area:[1-9]\d*$/),
  neighborhood: z.string(),
  district: z.string().nullable(),
  region: z.string().nullable(),
  country: z.string().trim().min(1),
  countryCode: z.literal("ET"),
  geographicProvider: z.literal("openstreetmap"),
  cityAreaId: z.number().int().positive(),
  featureOsmType: z.enum(["N", "W", "R"]).nullable(),
  featureOsmId: z.number().int().positive().nullable(),
}).refine(
  (location) =>
    location.cityId === `osm:area:${location.cityAreaId}`,
  "City identity must match its OpenStreetMap boundary.",
);
const locationResolutionSchema: z.ZodType<LocationResolution> =
  z.discriminatedUnion("status", [
    z.object({
      status: z.literal("resolved"),
      location: normalizedPropertyLocationSchema,
    }),
    z.object({
      status: z.literal("unresolved"),
      reason: z.enum([
        "outside_ethiopia",
        "no_reverse_geocode",
        "city_boundary_missing",
        "ambiguous_city_boundary",
      ]),
      coordinates: coordinatesSchema,
    }),
  ]);
const searchResponseSchema = z.object({
  locations: z.array(geocodingFeatureSchema),
});
const reverseResponseSchema = z.object({
  location: geocodingFeatureSchema.nullable(),
});
const resolutionResponseSchema = z.object({
  resolution: locationResolutionSchema,
});
const propertyLocationResponseSchema = z.object({
  location: normalizedPropertyLocationSchema,
});

export class LocationApiError extends Error {
  public readonly status: number;

  constructor(
    message: string,
    status: number,
  ) {
    super(message);
    this.name = "LocationApiError";
    this.status = status;
  }
}

function getErrorMessage(value: unknown): string | null {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    return value.error;
  }
  return null;
}

async function requestLocation<T>(
  path: string,
  schema: z.ZodType<T>,
  options: {
    signal?: AbortSignal;
    method?: "GET" | "POST";
    body?: unknown;
    authorization?: string;
  } = {},
): Promise<T> {
  if (!API_BASE_URL) {
    throw new LocationApiError(
      "Location API URL is not configured.",
      500,
    );
  }

  let url: URL;
  try {
    url = new URL(path, API_BASE_URL);
  } catch {
    throw new LocationApiError(
      "Location API URL is invalid.",
      500,
    );
  }
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);
  const abortRequest = () => controller.abort();
  options.signal?.addEventListener("abort", abortRequest, {
    once: true,
  });
  if (options.signal?.aborted) {
    controller.abort();
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(options.body === undefined
          ? {}
          : { "Content-Type": "application/json" }),
        ...(options.authorization
          ? { Authorization: options.authorization }
          : {}),
      },
      ...(options.body === undefined
        ? {}
        : { body: JSON.stringify(options.body) }),
      signal: controller.signal,
    });
  } catch (error: unknown) {
    if (options.signal?.aborted) {
      throw error;
    }
    if (timedOut) {
      throw new LocationApiError(
        "Location request timed out. Try again.",
        504,
      );
    }
    throw new LocationApiError(
      `Unable to connect to the location service at ${url.host}.`,
      503,
    );
  } finally {
    clearTimeout(timeoutId);
    options.signal?.removeEventListener("abort", abortRequest);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new LocationApiError(
      "The location service returned invalid JSON.",
      502,
    );
  }
  if (!response.ok) {
    throw new LocationApiError(
      getErrorMessage(payload) ??
        `Location request failed with status ${response.status}.`,
      response.status,
    );
  }

  const result = schema.safeParse(payload);
  if (!result.success) {
    throw new LocationApiError(
      "The location service returned an invalid response.",
      502,
    );
  }
  return result.data;
}

export async function searchLocations(
  request: GeocodingRequest,
  signal?: AbortSignal,
): Promise<GeocodingResponse> {
  const query = new URLSearchParams({
    q: request.query.trim(),
    limit: String(request.limit),
  });
  const result = await requestLocation(
    `/api/location/search?${query.toString()}`,
    searchResponseSchema,
    { signal },
  );
  return {
    locations: result.locations,
    total: result.locations.length,
  };
}

export async function reverseGeocode(
  request: ReverseGeocodingRequest,
  signal?: AbortSignal,
): Promise<GeocodingFeature | null> {
  const query = new URLSearchParams({
    lat: String(request.latitude),
    lon: String(request.longitude),
  });
  const result = await requestLocation(
    `/api/location/reverse?${query.toString()}`,
    reverseResponseSchema,
    { signal },
  );
  return result.location;
}

export async function resolveLocation(
  request: ReverseGeocodingRequest,
  signal?: AbortSignal,
): Promise<LocationResolution> {
  const query = new URLSearchParams({
    lat: String(request.latitude),
    lon: String(request.longitude),
  });
  const result = await requestLocation(
    `/api/location/resolve?${query.toString()}`,
    resolutionResponseSchema,
    { signal },
  );
  return result.resolution;
}

export async function resolveCityIdentity(
  query: string,
  signal?: AbortSignal,
): Promise<{ cityId: string; city: string }> {
  const search = await searchLocations(
    { query, limit: 5 },
    signal,
  );
  const candidate = search.locations[0];
  if (!candidate) {
    throw new LocationApiError(
      "No Ethiopian location matched that search.",
      422,
    );
  }
  const result = await resolveLocation(
    candidate.coordinates,
    signal,
  );
  if (result.status !== "resolved") {
    throw new LocationApiError(
      "The destination does not have a confidently identified city boundary.",
      422,
    );
  }
  return {
    cityId: result.location.cityId,
    city: result.location.city,
  };
}

export async function savePropertyLocation(
  propertyId: string,
  coordinates: ReverseGeocodingRequest,
): Promise<NormalizedPropertyLocation> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new LocationApiError(
      "Sign in before saving a property location.",
      401,
    );
  }
  const token = await currentUser.getIdToken();
  const result = await requestLocation(
    "/api/location/property",
    propertyLocationResponseSchema,
    {
      method: "POST",
      body: {
        propertyId,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
      },
      authorization: `Bearer ${token}`,
    },
  );
  return result.location;
}
