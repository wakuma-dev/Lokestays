import { z } from "zod";
import {
  searchLocations,
  reverseGeocode,
  LocationProviderError,
} from "../../../../src/feature/property/api/photon.api";
import type { Coordinates } from "../../../../src/feature/property/types/location.types";
import {
  resolveLocationHierarchy,
  GeographicHierarchyError,
} from "../services/hierarchy.service";
import {
  FirestoreServiceError,
  persistPropertyLocation,
  verifyFirebaseIdentity,
} from "../services/firestore.service";
import type { Env } from "../types/location.types";

const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(150),
  limit: z.coerce.number().int().min(1).max(10).default(5),
});
const coordinatesQuerySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lon: z.coerce.number().finite().min(-180).max(180),
});
const propertyLocationRequestSchema = z.object({
  propertyId: z.string().trim().min(1).max(150).refine(
    (value) => !value.includes("/"),
    "Property ID cannot contain a slash.",
  ),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
}).strict();
const MAX_PROPERTY_LOCATION_BODY_BYTES = 1_024;

function getAllowedOrigins(env: Env): Set<string> {
  return new Set(
    env.ALLOWED_ORIGINS.split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  );
}

function jsonResponse(
  data: unknown,
  status: number,
  origin: string | null,
  env: Env,
): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  });
  if (origin && getAllowedOrigins(env).has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function getBearerToken(request: Request): string {
  const authorization = request.headers.get("Authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  if (!match?.[1]) {
    throw new FirestoreServiceError(
      "Firebase authentication is required.",
      401,
    );
  }
  return match[1];
}

function parseCoordinates(
  params: z.infer<typeof coordinatesQuerySchema>,
): Coordinates {
  return {
    latitude: params.lat,
    longitude: params.lon,
  };
}

export async function handleLocationRequest(
  request: Request,
  env: Env,
): Promise<Response> {
  const origin = request.headers.get("Origin");
  if (origin && !getAllowedOrigins(env).has(origin)) {
    return jsonResponse(
      { error: "Origin not allowed." },
      403,
      null,
      env,
    );
  }
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: jsonResponse({}, 200, origin, env).headers,
    });
  }
  if (!new URL(request.url).pathname.startsWith("/api/location/")) {
    return jsonResponse(
      { error: "Location route not found." },
      404,
      origin,
      env,
    );
  }

  const url = new URL(request.url);
  const knownPaths = new Set([
    "/api/location/search",
    "/api/location/reverse",
    "/api/location/resolve",
    "/api/location/property",
  ]);
  if (!knownPaths.has(url.pathname)) {
    return jsonResponse(
      { error: "Location route not found." },
      404,
      origin,
      env,
    );
  }
  if (
    (url.pathname === "/api/location/property" &&
      request.method !== "POST") ||
    (url.pathname !== "/api/location/property" &&
      request.method !== "GET")
  ) {
    return jsonResponse(
      { error: "Method not allowed." },
      405,
      origin,
      env,
    );
  }

  try {
    if (request.method === "GET" && url.pathname === "/api/location/search") {
      const params = searchQuerySchema.safeParse({
        q: url.searchParams.get("q"),
        limit: url.searchParams.get("limit") ?? undefined,
      });
      if (!params.success) {
        return jsonResponse(
          { error: "Invalid location search query." },
          400,
          origin,
          env,
        );
      }
      const locations = await searchLocations(
        env,
        {
          query: params.data.q,
          limit: params.data.limit,
        },
        request.signal,
      );
      return jsonResponse(
        { locations },
        200,
        origin,
        env,
      );
    }

    if (request.method === "GET" && url.pathname === "/api/location/reverse") {
      const params = coordinatesQuerySchema.safeParse({
        lat: url.searchParams.get("lat"),
        lon: url.searchParams.get("lon"),
      });
      if (!params.success) {
        return jsonResponse(
          { error: "Invalid coordinates." },
          400,
          origin,
          env,
        );
      }
      const location = await reverseGeocode(
        env,
        parseCoordinates(params.data),
        request.signal,
      );
      return jsonResponse(
        { location },
        200,
        origin,
        env,
      );
    }

    if (request.method === "GET" && url.pathname === "/api/location/resolve") {
      const params = coordinatesQuerySchema.safeParse({
        lat: url.searchParams.get("lat"),
        lon: url.searchParams.get("lon"),
      });
      if (!params.success) {
        return jsonResponse(
          { error: "Invalid coordinates." },
          400,
          origin,
          env,
        );
      }
      const resolution = await resolveLocationHierarchy(
        env,
        parseCoordinates(params.data),
        request.signal,
      );
      return jsonResponse(
        { resolution },
        200,
        origin,
        env,
      );
    }

    if (request.method === "POST" && url.pathname === "/api/location/property") {
      const contentType = request.headers.get("Content-Type");
      if (
        contentType === null ||
        !contentType.toLowerCase().startsWith("application/json")
      ) {
        return jsonResponse(
          { error: "Content-Type must be application/json." },
          415,
          origin,
          env,
        );
      }
      const contentLength = request.headers.get("Content-Length");
      if (
        contentLength !== null &&
        Number(contentLength) > MAX_PROPERTY_LOCATION_BODY_BYTES
      ) {
        return jsonResponse(
          { error: "Request body is too large." },
          413,
          origin,
          env,
        );
      }
      let payload: unknown;
      try {
        const rawBody = await request.text();
        if (
          new TextEncoder().encode(rawBody).byteLength >
          MAX_PROPERTY_LOCATION_BODY_BYTES
        ) {
          return jsonResponse(
            { error: "Request body is too large." },
            413,
            origin,
            env,
          );
        }
        payload = JSON.parse(rawBody);
      } catch {
        return jsonResponse(
          { error: "Invalid JSON request body." },
          400,
          origin,
          env,
        );
      }
      const parsed = propertyLocationRequestSchema.safeParse(payload);
      if (!parsed.success) {
        return jsonResponse(
          { error: "Invalid property location request." },
          400,
          origin,
          env,
        );
      }
      if (
        !env.FIREBASE_PROJECT_ID ||
        !env.FIREBASE_SERVICE_ACCOUNT_EMAIL ||
        !env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY
      ) {
        throw new FirestoreServiceError(
          "Secure property location persistence is not configured.",
          503,
        );
      }
      const identity = await verifyFirebaseIdentity(
        getBearerToken(request),
        env.FIREBASE_PROJECT_ID,
      );
      const resolution = await resolveLocationHierarchy(
        env,
        {
          latitude: parsed.data.latitude,
          longitude: parsed.data.longitude,
        },
        request.signal,
      );
      if (resolution.status !== "resolved") {
        return jsonResponse(
          {
            error: "The location could not be confidently resolved.",
            resolution,
          },
          422,
          origin,
          env,
        );
      }
      await persistPropertyLocation(
        env,
        identity,
        parsed.data.propertyId,
        resolution.location,
      );
      return jsonResponse(
        { location: resolution.location },
        200,
        origin,
        env,
      );
    }

    return jsonResponse(
      { error: "Location route not found." },
      404,
      origin,
      env,
    );
  } catch (error: unknown) {
    if (
      error instanceof LocationProviderError ||
      error instanceof GeographicHierarchyError ||
      error instanceof FirestoreServiceError
    ) {
      return jsonResponse(
        { error: error.message },
        error.status,
        origin,
        env,
      );
    }
    console.error("LOCATION_REQUEST_FAILED", {
      message:
        error instanceof Error ? error.message : "Unknown error",
    });
    return jsonResponse(
      { error: "Unable to process location request." },
      502,
      origin,
      env,
    );
  }
}
