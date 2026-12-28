import { z } from "zod";
import { photonResponseSchema } from "../schema/photonSchema";
import { mapPhotonFeature } from "../utils/photon.mapper";
import type {
  Env,
  GeocodingFeature,
  GeocodingRequest,
  ReverseGeocodingRequest,
} from "../types/location.types";
const SEARCH_LIMIT = 5;
const REQUEST_TIMEOUT_MS = 5_000;
export class LocationProviderError extends Error {
  public readonly status: number;

  constructor(
    message: string,
    status: number,
  ) {
    super(message);
    this.name = "LocationProviderError";
    this.status = status;
  }
}
const searchRequestSchema = z.object({
  query: z.string().trim().min(2).max(150),
  limit: z.number().int().min(1).max(10).optional(),
});
const reverseRequestSchema = z.object({
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
});
async function fetchPhoton(
  url: URL,
  signal?: AbortSignal,
): Promise<GeocodingFeature[]> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      signal: signal
        ? AbortSignal.any([
            signal,
            AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          ])
        : AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error: unknown) {
    if (signal?.aborted) {
      throw error;
    }
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new LocationProviderError(
        "Location provider request timed out.",
        504,
      );
    }
    throw new LocationProviderError(
      "Location provider is unavailable.",
      503,
    );
  }
  if (!response.ok) {
    throw new LocationProviderError(
      response.status === 429
        ? "Location provider is throttling requests."
        : `Location provider returned HTTP ${response.status}.`,
      response.status === 429 ? 429 : 502,
    );
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new LocationProviderError(
      "Location provider returned invalid JSON.",
      502,
    );
  }
  const result = photonResponseSchema.safeParse(payload);
  if (!result.success) {
    throw new LocationProviderError(
      "Location provider returned an invalid response.",
      502,
    );
  }
  return result.data.features.map(mapPhotonFeature);
}
export async function searchLocations(
  env: Env,
  request: GeocodingRequest,
  signal?: AbortSignal,
): Promise<GeocodingFeature[]> {
  const validatedRequest = searchRequestSchema.parse(request);
  const url = new URL("/api/", env.PHOTON_URL);
  url.searchParams.set("q", validatedRequest.query);
  url.searchParams.set(
    "limit",
    String(Math.max(
      validatedRequest.limit ?? SEARCH_LIMIT,
      SEARCH_LIMIT,
    )),
  );
  const locations = await fetchPhoton(url, signal);
  return locations
    .filter((location) => location.countryCode === "ET")
    .slice(0, validatedRequest.limit ?? SEARCH_LIMIT);
}
export async function reverseGeocode(
  env: Env,
  request: ReverseGeocodingRequest,
  signal?: AbortSignal,
): Promise<GeocodingFeature | null> {
  const validatedRequest = reverseRequestSchema.parse(request);
  const url = new URL("/reverse", env.PHOTON_URL);
  url.searchParams.set(
    "lat",
    String(validatedRequest.latitude),
  );
  url.searchParams.set(
    "lon",
    String(validatedRequest.longitude),
  );
  const locations = await fetchPhoton(url, signal);
  return locations[0] ?? null;
}