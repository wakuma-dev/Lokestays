import { discoverNearbyPlaces } from "../src/feature/property/services/overpass.service";
import type {
  NearbyPlacesRequest,
  NearbyPlacesResponse,
} from "../src/feature/property/types/location.types";

interface Env {
  OVERPASS_URL: string;
  ALLOWED_ORIGINS: string;
}

function isNearbyPlacesRequest(
  value: unknown,
): value is NearbyPlacesRequest {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (
    !("latitude" in value) ||
    !("longitude" in value) ||
    !("radiusMeters" in value)
  ) {
    return false;
  }

  const { latitude, longitude, radiusMeters } = value;

  return (
    typeof latitude === "number" &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    typeof longitude === "number" &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180 &&
    typeof radiusMeters === "number" &&
    Number.isInteger(radiusMeters) &&
    radiusMeters >= 100 &&
    radiusMeters <= 5000
  );
}

function createResponse(
  body: unknown,
  status: number,
  origin: string | null,
  env: Env,
): Response {
  const allowedOrigins = env.ALLOWED_ORIGINS
    .split(",")
    .map((item) => item.trim());

  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });

  if (origin && allowedOrigins.includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
  }

  return new Response(JSON.stringify(body), {
    status,
    headers,
  });
}

export default {
  async fetch(
    request: Request,
    env: Env,
  ): Promise<Response> {
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") {
      const allowedOrigins = env.ALLOWED_ORIGINS
        .split(",")
        .map((item) => item.trim());

      if (!origin || !allowedOrigins.includes(origin)) {
        return new Response(null, { status: 403 });
      }

      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin",
        },
      });
    }

    if (request.method !== "POST") {
      return createResponse(
        { error: "Method not allowed" },
        405,
        origin,
        env,
      );
    }

    if (
      origin &&
      !env.ALLOWED_ORIGINS.split(",")
        .map((item) => item.trim())
        .includes(origin)
    ) {
      return createResponse(
        { error: "Origin not allowed" },
        403,
        origin,
        env,
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return createResponse(
        { error: "Invalid JSON body" },
        400,
        origin,
        env,
      );
    }

    if (!isNearbyPlacesRequest(body)) {
      return createResponse(
        { error: "Invalid location parameters" },
        400,
        origin,
        env,
      );
    }

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      25_000,
    );

    try {
      const places = await discoverNearbyPlaces(
        {
          latitude: body.latitude,
          longitude: body.longitude,
        },
        body.radiusMeters,
        controller.signal,
        env.OVERPASS_URL,
      );

      const result: NearbyPlacesResponse = {
        places: places.slice(0, 30),
        total: Math.min(places.length, 30),
      };

      return createResponse(
        result,
        200,
        origin,
        env,
      );
    } catch {
      return createResponse(
        { error: "Nearby places service temporarily unavailable" },
        503,
        origin,
        env,
      );
    } finally {
      clearTimeout(timeout);
    }
  },
};