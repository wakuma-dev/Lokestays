import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifyFirebaseIdentity: vi.fn(),
  scanApprovedLocationCandidates: vi.fn(),
  persistPropertyLocation: vi.fn(),
  getApprovedPropertyLocationForBackfill: vi.fn(),
  persistApprovedPropertyLocation: vi.fn(),
  resolveLocationHierarchy: vi.fn(),
}));

vi.mock("../services/firestore.service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../services/firestore.service")>();
  return {
    ...actual,
    verifyFirebaseIdentity: (
      ...args: Parameters<typeof actual.verifyFirebaseIdentity>
    ) => mocks.verifyFirebaseIdentity(...args),
    scanApprovedLocationCandidates: (
      ...args: Parameters<typeof actual.scanApprovedLocationCandidates>
    ) => mocks.scanApprovedLocationCandidates(...args),
    persistPropertyLocation: (
      ...args: Parameters<typeof actual.persistPropertyLocation>
    ) => mocks.persistPropertyLocation(...args),
    getApprovedPropertyLocationForBackfill: (
      ...args: Parameters<
        typeof actual.getApprovedPropertyLocationForBackfill
      >
    ) => mocks.getApprovedPropertyLocationForBackfill(...args),
    persistApprovedPropertyLocation: (
      ...args: Parameters<typeof actual.persistApprovedPropertyLocation>
    ) => mocks.persistApprovedPropertyLocation(...args),
  };
});

vi.mock("../services/hierarchy.service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../services/hierarchy.service")>();
  return {
    ...actual,
    resolveLocationHierarchy: (
      ...args: Parameters<typeof actual.resolveLocationHierarchy>
    ) => mocks.resolveLocationHierarchy(...args),
  };
});

import { handleLocationRequest } from "./location.routes";

const env = {
  OVERPASS_URL: "https://overpass.example.test/api",
  PHOTON_URL: "https://photon.example.test",
  ALLOWED_ORIGINS: "https://lokestays.example.test",
  FIREBASE_PROJECT_ID: "lokestays-test",
  FIREBASE_SERVICE_ACCOUNT_EMAIL: "worker@example.test",
  FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY: "not-used-by-these-tests",
};
const adminIdentity = { uid: "admin-1", isAdmin: true };
const normalizedLocation = {
  latitude: 7.05,
  longitude: 38.47,
  address: "Hawassa, Ethiopia",
  city: "Hawassa",
  cityId: "osm:area:3600000020",
  neighborhood: "",
  district: null,
  region: null,
  country: "Ethiopia",
  countryCode: "ET" as const,
  geographicProvider: "openstreetmap" as const,
  cityAreaId: 3_600_000_020,
  featureOsmType: null,
  featureOsmId: 123,
};
const originalUpdateTime = "2026-12-01T10:00:00.000000Z";

function makeRequest(
  path: string,
  body: string,
  options: { authenticated?: boolean } = {},
): Request {
  return new Request(`https://location.example.test${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(options.authenticated === false
        ? {}
        : { Authorization: "Bearer signed-token" }),
    },
    body,
  });
}

describe("location backfill routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.verifyFirebaseIdentity.mockResolvedValue(adminIdentity);
    mocks.getApprovedPropertyLocationForBackfill.mockResolvedValue({
      status: "needs_backfill",
      latitude: 7.05,
      longitude: 38.47,
      updateTime: originalUpdateTime,
    });
    mocks.resolveLocationHierarchy.mockResolvedValue({
      status: "resolved",
      location: normalizedLocation,
    });
  });

  describe("host property location route", () => {
    const hostIdentity = { uid: "host-1", isAdmin: false };

    beforeEach(() => {
      vi.clearAllMocks();
      mocks.verifyFirebaseIdentity.mockResolvedValue(hostIdentity);
      mocks.resolveLocationHierarchy.mockResolvedValue({
        status: "resolved",
        location: normalizedLocation,
      });
    });

    it("persists only the resolved, normalized location for the authenticated host", async () => {
      const response = await handleLocationRequest(
        makeRequest(
          "/api/location/property",
          JSON.stringify({
            propertyId: "draft-1",
            latitude: 7.05,
            longitude: 38.47,
          }),
        ),
        env,
      );

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        location: normalizedLocation,
      });
      expect(mocks.persistPropertyLocation).toHaveBeenCalledWith(
        env,
        hostIdentity,
        "draft-1",
        normalizedLocation,
      );
    });

    it("keeps an unresolved draft location unchanged", async () => {
      mocks.resolveLocationHierarchy.mockResolvedValue({
        status: "unresolved",
        reason: "ambiguous_city_boundary",
        coordinates: { latitude: 7.05, longitude: 38.47 },
      });

      const response = await handleLocationRequest(
        makeRequest(
          "/api/location/property",
          JSON.stringify({
            propertyId: "draft-1",
            latitude: 7.05,
            longitude: 38.47,
          }),
        ),
        env,
      );

      expect(response.status).toBe(422);
      expect(mocks.persistPropertyLocation).not.toHaveBeenCalled();
    });
  });

  it.each([
    ["/api/location/backfill/scan", {}],
    ["/api/location/backfill/property", { propertyId: "property-1" }],
  ])("rejects non-admin users at %s", async (path, body) => {
    mocks.verifyFirebaseIdentity.mockResolvedValue({
      uid: "host-1",
      isAdmin: false,
    });

    const response = await handleLocationRequest(
      makeRequest(path, JSON.stringify(body)),
      env,
    );

    expect(response.status).toBe(403);
    expect(mocks.scanApprovedLocationCandidates).not.toHaveBeenCalled();
    expect(
      mocks.getApprovedPropertyLocationForBackfill,
    ).not.toHaveBeenCalled();
  });

  it("returns 401 when authentication is missing", async () => {
    const response = await handleLocationRequest(
      makeRequest(
        "/api/location/backfill/scan",
        "{}",
        { authenticated: false },
      ),
      env,
    );

    expect(response.status).toBe(401);
    expect(mocks.verifyFirebaseIdentity).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid JSON", async () => {
    const response = await handleLocationRequest(
      makeRequest("/api/location/backfill/scan", "{"),
      env,
    );

    expect(response.status).toBe(400);
    expect(mocks.verifyFirebaseIdentity).not.toHaveBeenCalled();
  });

  it("rejects malformed property IDs", async () => {
    const response = await handleLocationRequest(
      makeRequest(
        "/api/location/backfill/property",
        JSON.stringify({ propertyId: "invalid/id" }),
      ),
      env,
    );

    expect(response.status).toBe(400);
    expect(
      mocks.getApprovedPropertyLocationForBackfill,
    ).not.toHaveBeenCalled();
  });

  it("defaults to dry-run and never persists", async () => {
    const response = await handleLocationRequest(
      makeRequest(
        "/api/location/backfill/property",
        JSON.stringify({ propertyId: "property-1" }),
      ),
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "ready" });
    expect(mocks.persistApprovedPropertyLocation).not.toHaveBeenCalled();
  });

  it("persists only when dryRun is false and passes the original update time", async () => {
    const response = await handleLocationRequest(
      makeRequest(
        "/api/location/backfill/property",
        JSON.stringify({
          propertyId: "property-1",
          dryRun: false,
        }),
      ),
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "updated" });
    expect(mocks.persistApprovedPropertyLocation).toHaveBeenCalledWith(
      env,
      adminIdentity,
      "property-1",
      originalUpdateTime,
      normalizedLocation,
    );
  });

  it("never persists an unresolved location", async () => {
    mocks.resolveLocationHierarchy.mockResolvedValue({
      status: "unresolved",
      reason: "ambiguous_city_boundary",
      coordinates: { latitude: 7.05, longitude: 38.47 },
    });

    const response = await handleLocationRequest(
      makeRequest(
        "/api/location/backfill/property",
        JSON.stringify({
          propertyId: "property-1",
          dryRun: false,
        }),
      ),
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "unresolved",
      reason: "ambiguous_city_boundary",
    });
    expect(mocks.persistApprovedPropertyLocation).not.toHaveBeenCalled();
  });

  it("does not resolve or persist an already-normalized location", async () => {
    mocks.getApprovedPropertyLocationForBackfill.mockResolvedValue({
      status: "already_normalized",
    });

    const response = await handleLocationRequest(
      makeRequest(
        "/api/location/backfill/property",
        JSON.stringify({ propertyId: "property-1", dryRun: false }),
      ),
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "already_normalized",
    });
    expect(mocks.resolveLocationHierarchy).not.toHaveBeenCalled();
    expect(mocks.persistApprovedPropertyLocation).not.toHaveBeenCalled();
  });
});
