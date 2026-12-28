import type {
  Env,
  NearbyPlacesRequest,
} from "./types/location.types";
import { discoverNearbyPlaces } from "./services/overpass.service";
import { handleLocationRequest } from "./routes/location.routes";
const MAX_BODY_SIZE = 2_048;
const REQUEST_TIMEOUT_MS = 25_000;
const ALLOWED_RADIUS_MIN = 100;
const ALLOWED_RADIUS_MAX = 5_000;
function getCorsHeaders(
  origin: string | null,
  env: Env,
): Headers {
  const headers = new Headers({
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  });
  const allowedOrigins = env.ALLOWED_ORIGINS
    .split(",")
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
  if (origin !== null && allowedOrigins.includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  return headers;
}
function createResponse(
  data: unknown,
  status: number,
  corsHeaders: Headers,
): Response {
  const headers = new Headers(corsHeaders);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(JSON.stringify(data), {
    status,
    headers,
  });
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
function isNearbyPlacesRequest(
  value: unknown,
): value is NearbyPlacesRequest {
  if (!isRecord(value)) {
    return false;
  }
  const { latitude, longitude, radiusMeters } = value;
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    typeof radiusMeters !== "number"
  ) {
    return false;
  }
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180 &&
    Number.isInteger(radiusMeters) &&
    radiusMeters >= ALLOWED_RADIUS_MIN &&
    radiusMeters <= ALLOWED_RADIUS_MAX
  );
}
async function handleRequest(
  request: Request,
  env: Env,
): Promise<Response> {
  const origin = request.headers.get("Origin");
  const corsHeaders = getCorsHeaders(origin, env);
  if (
    origin !== null &&
    !corsHeaders.has("Access-Control-Allow-Origin")
  ) {
    return createResponse(
      { error: "Origin not allowed." },
      403,
      corsHeaders,
    );
  }
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }
  if (request.method !== "POST") {
    return createResponse(
      { error: "Method not allowed." },
      405,
      corsHeaders,
    );
  }
  const contentType = request.headers.get("Content-Type");
  if (
    contentType === null ||
    !contentType.toLowerCase().startsWith("application/json")
  ) {
    return createResponse(
      { error: "Content-Type must be application/json." },
      415,
      corsHeaders,
    );
  }
  const contentLength = request.headers.get("Content-Length");
  if (
    contentLength !== null &&
    Number(contentLength) > MAX_BODY_SIZE
  ) {
    return createResponse(
      { error: "Request body is too large." },
      413,
      corsHeaders,
    );
  }
  let body: unknown;
  try {
    const rawBody = await request.text();
    if (
      new TextEncoder().encode(rawBody).byteLength >
      MAX_BODY_SIZE
    ) {
      return createResponse(
        { error: "Request body is too large." },
        413,
        corsHeaders,
      );
    }
    body = JSON.parse(rawBody);
  } catch {
    return createResponse(
      { error: "Invalid JSON request body." },
      400,
      corsHeaders,
    );
  }
  if (!isNearbyPlacesRequest(body)) {
    return createResponse(
      { error: "Invalid coordinates or search radius." },
      400,
      corsHeaders,
    );
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS,
  );
  try {
    const places = await discoverNearbyPlaces(
      body,
      env.OVERPASS_URL,
      controller.signal,
    );
    return createResponse(
      {
        places,
        total: places.length,
      },
      200,
      corsHeaders,
    );
  } catch (error: unknown) {
    console.error(
      "[Location Service] Discovery failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return createResponse(
      {
        error: "Nearby places are temporarily unavailable.",
      },
      503,
      corsHeaders,
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
export default {
  async fetch(
    request: Request,
    env: Env,
  ): Promise<Response> {
    if (new URL(request.url).pathname.startsWith("/api/location/")) {
      return handleLocationRequest(request, env);
    }
    return handleRequest(request, env);
  },
};