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
  getApprovedPropertyLocationForBackfill,
  persistPropertyLocation,
  persistApprovedPropertyLocation,
  scanApprovedLocationCandidates,
  verifyFirebaseIdentity,
} from "../services/firestore.service";
import { logLocationBackfillDiagnostic } from "../services/location-backfill.diagnostics";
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
const locationBackfillScanRequestSchema = z.object({
  pageToken: z.string().max(4_096).optional(),
}).strict();
const locationBackfillPropertyRequestSchema = z.object({
  propertyId: z.string().trim().min(1).max(150).refine(
    (value) => !value.includes("/"),
    "Property ID cannot contain a slash.",
  ),
  dryRun: z.boolean().default(true),
}).strict();
const MAX_PROPERTY_LOCATION_BODY_BYTES = 1_024;
const MAX_BACKFILL_BODY_BYTES = 8_192;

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
      "authentication_required",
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
    "/api/location/backfill/scan",
    "/api/location/backfill/property",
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
    (url.pathname.startsWith("/api/location/backfill/") &&
      request.method !== "POST") ||
    (url.pathname !== "/api/location/property" &&
      !url.pathname.startsWith("/api/location/backfill/") &&
      request.method !== "GET")
  ) {
    return jsonResponse(
      { error: "Method not allowed." },
      405,
      origin,
      env,
    );
  }

  const backfillRoute =
    url.pathname === "/api/location/backfill/scan"
      ? "scan"
      : url.pathname === "/api/location/backfill/property"
        ? "property"
        : null;
  if (backfillRoute) {
    logLocationBackfillDiagnostic("request_received", {
      route: backfillRoute,
    });
  }

  try {
    if (
      request.method === "POST" &&
      url.pathname.startsWith("/api/location/backfill/")
    ) {
      const maxBodyBytes = MAX_BACKFILL_BODY_BYTES;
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
        Number(contentLength) > maxBodyBytes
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
          new TextEncoder().encode(rawBody).byteLength > maxBodyBytes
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
      const identity = await verifyFirebaseIdentity(
        getBearerToken(request),
        env.FIREBASE_PROJECT_ID,
      );
      if (!identity.isAdmin) {
        logLocationBackfillDiagnostic("authorization_failed", {
          ...(backfillRoute ? { route: backfillRoute } : {}),
          errorCode: "admin_required",
          httpStatus: 403,
        });
        throw new FirestoreServiceError(
          "Administrator access is required to backfill approved property locations.",
          403,
          "admin_required",
        );
      }
      logLocationBackfillDiagnostic("admin_authorized", {
        ...(backfillRoute ? { route: backfillRoute } : {}),
      });

      if (url.pathname === "/api/location/backfill/scan") {
        const parsed =
          locationBackfillScanRequestSchema.safeParse(payload);
        if (!parsed.success) {
          logLocationBackfillDiagnostic("request_rejected", {
            route: "scan",
            errorCode: "invalid_backfill_scan_request",
            httpStatus: 400,
          });
          return jsonResponse(
            { error: "Invalid location backfill scan request." },
            400,
            origin,
            env,
          );
        }
        const page = await scanApprovedLocationCandidates(
          env,
          parsed.data.pageToken,
        );
        logLocationBackfillDiagnostic("scan_response_ready", {
          route: "scan",
          scannedDocuments: page.scannedDocuments,
          approvedProperties: page.approvedPropertiesScanned,
          candidateCount: page.propertyIds.length,
          alreadyNormalizedCount:
            page.alreadyNormalizedPropertyIds.length,
          skippedCount: page.skippedProperties.length,
        });
        return jsonResponse(
          page,
          200,
          origin,
          env,
        );
      }

      if (url.pathname === "/api/location/backfill/property") {
        const parsed =
          locationBackfillPropertyRequestSchema.safeParse(payload);
        if (!parsed.success) {
          logLocationBackfillDiagnostic("request_rejected", {
            route: "property",
            errorCode: "invalid_backfill_property_request",
            httpStatus: 400,
          });
          return jsonResponse(
            { error: "Invalid location backfill property request." },
            400,
            origin,
            env,
          );
        }
        logLocationBackfillDiagnostic("property_resolution_started", {
          propertyId: parsed.data.propertyId,
          dryRun: parsed.data.dryRun,
        });
        const currentLocation =
          await getApprovedPropertyLocationForBackfill(
            env,
            identity,
            parsed.data.propertyId,
          );
        if (currentLocation.status === "already_normalized") {
          logLocationBackfillDiagnostic("property_already_normalized", {
            propertyId: parsed.data.propertyId,
          });
          return jsonResponse(
            { status: "already_normalized" },
            200,
            origin,
            env,
          );
        }
        const resolution = await resolveLocationHierarchy(
          env,
          {
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude,
          },
          request.signal,
          (diagnostic) =>
            logLocationBackfillDiagnostic(diagnostic.stage, {
              propertyId: parsed.data.propertyId,
              ...(diagnostic.reason
                ? { reason: diagnostic.reason }
                : {}),
              ...(diagnostic.errorCode
                ? { errorCode: diagnostic.errorCode }
                : {}),
              ...(diagnostic.httpStatus !== undefined
                ? { httpStatus: diagnostic.httpStatus }
                : {}),
              ...(diagnostic.boundaryCount !== undefined
                ? { boundaryCount: diagnostic.boundaryCount }
                : {}),
              ...(diagnostic.cityAreaId !== undefined
                ? { cityAreaId: diagnostic.cityAreaId }
                : {}),
              ...(diagnostic.validationIssues
                ? { validationIssues: diagnostic.validationIssues }
                : {}),
            }),
        );
        if (resolution.status !== "resolved") {
          logLocationBackfillDiagnostic("property_resolution_unresolved", {
            propertyId: parsed.data.propertyId,
            reason: resolution.reason,
          });
          return jsonResponse(
            {
              status: "unresolved",
              reason: resolution.reason,
            },
            200,
            origin,
            env,
          );
        }
        if (!parsed.data.dryRun) {
          await persistApprovedPropertyLocation(
            env,
            identity,
            parsed.data.propertyId,
            currentLocation.updateTime,
            resolution.location,
          );
        }
        logLocationBackfillDiagnostic(
          parsed.data.dryRun ? "property_dry_run_ready" : "property_migration_succeeded",
          { propertyId: parsed.data.propertyId },
        );
        return jsonResponse(
          {
            status: parsed.data.dryRun ? "ready" : "updated",
            city: resolution.location.city,
            cityId: resolution.location.cityId,
          },
          200,
          origin,
          env,
        );
      }
    }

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
    if (backfillRoute) {
      logLocationBackfillDiagnostic("request_failed", {
        route: backfillRoute,
        errorCode:
          error instanceof FirestoreServiceError
            ? error.code
            : error instanceof LocationProviderError
              ? `location_provider_http_${error.status}`
              : error instanceof GeographicHierarchyError
                ? `geographic_hierarchy_http_${error.status}`
                : "location_backfill_unexpected_error",
        httpStatus:
          error instanceof FirestoreServiceError ||
          error instanceof LocationProviderError ||
          error instanceof GeographicHierarchyError
            ? error.status
            : 502,
      });
    }
    if (
      error instanceof LocationProviderError ||
      error instanceof GeographicHierarchyError ||
      error instanceof FirestoreServiceError
    ) {
      return jsonResponse(
        {
          error: error.message,
          ...(error instanceof FirestoreServiceError
            ? { errorCode: error.code }
            : {}),
        },
        error.status,
        origin,
        env,
      );
    }
    if (!backfillRoute) {
      console.error("LOCATION_REQUEST_FAILED", {
        message:
          error instanceof Error ? error.message : "Unknown error",
      });
    }
    return jsonResponse(
      { error: "Unable to process location request." },
      502,
      origin,
      env,
    );
  }
}
