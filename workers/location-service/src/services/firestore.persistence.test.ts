// @vitest-environment node
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { NormalizedPropertyLocation } from "../../../../src/feature/property/types/location.types";
import type { Env } from "../types/location.types";
import {
  getApprovedPropertyLocationForBackfill,
  persistApprovedPropertyLocation,
  persistPropertyLocation,
  scanApprovedLocationCandidates,
} from "./firestore.service";

const originalUpdateTime = "2026-12-01T10:00:00.000000Z";
const normalizedLocation: NormalizedPropertyLocation = {
  latitude: 7.05,
  longitude: 38.47,
  address: "Hawassa, Ethiopia",
  city: "Hawassa",
  cityId: "osm:area:3600000020",
  neighborhood: "",
  district: null,
  region: null,
  country: "Ethiopia",
  countryCode: "ET",
  geographicProvider: "openstreetmap",
  cityAreaId: 3_600_000_020,
  featureOsmType: null,
  featureOsmId: 123,
};

let env: Env;

function firestoreDocument(options: {
  updateTime?: string;
  status?: string;
  latitude?: number;
  longitude?: number;
  normalized?: boolean;
  featureOsmId?: number;
} = {}): Record<string, unknown> {
  const locationFields: Record<string, unknown> = {
    latitude: { doubleValue: options.latitude ?? 7.05 },
    longitude: { doubleValue: options.longitude ?? 38.47 },
    address: { stringValue: "Hawassa, Ethiopia" },
    city: { stringValue: "Hawassa" },
    neighborhood: { stringValue: "" },
    district: { nullValue: null },
    region: { nullValue: null },
  };
  if (options.normalized) {
    Object.assign(locationFields, {
      cityId: { stringValue: normalizedLocation.cityId },
      country: { stringValue: normalizedLocation.country },
      countryCode: { stringValue: "ET" },
      geographicProvider: { stringValue: "openstreetmap" },
      cityAreaId: {
        integerValue: String(normalizedLocation.cityAreaId),
      },
      featureOsmType: { nullValue: null },
      featureOsmId: {
        integerValue: String(options.featureOsmId ?? 123),
      },
    });
  }
  return {
    updateTime: options.updateTime ?? originalUpdateTime,
    fields: {
      hostId: { stringValue: "host-1" },
      status: { stringValue: options.status ?? "approved" },
      location: { mapValue: { fields: locationFields } },
    },
  };
}

function stubFirestore(
  documents: Record<string, unknown>[],
  patchStatus = 200,
) {
  const reads = [...documents];
  const patchUrls: URL[] = [];
  const patchBodies: unknown[] = [];
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const requestUrl =
        input instanceof URL
          ? input
          : new URL(input instanceof Request ? input.url : String(input));
      if (requestUrl.hostname === "oauth2.googleapis.com") {
        return new Response(
          JSON.stringify({
            access_token: "test-access-token",
            expires_in: 3_600,
          }),
          { status: 200 },
        );
      }
      if (init?.method === "PATCH") {
        patchUrls.push(requestUrl);
        patchBodies.push(
          typeof init.body === "string" ? JSON.parse(init.body) : null,
        );
        return new Response(null, { status: patchStatus });
      }
      const document = reads.shift();
      if (!document) {
        throw new Error("Unexpected Firestore read in test.");
      }
      return new Response(JSON.stringify(document), { status: 200 });
    },
  );
  vi.stubGlobal("fetch", fetchMock);
  return { fetchMock, patchUrls, patchBodies };
}

beforeAll(async () => {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2_048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  );
  if (!("privateKey" in keyPair)) {
    throw new Error("Expected an RSA key pair for Firestore service tests.");
  }
  const exportedKey = await crypto.subtle.exportKey(
    "pkcs8",
    keyPair.privateKey,
  );
  if (!(exportedKey instanceof ArrayBuffer)) {
    throw new Error("Expected an exported PKCS#8 private key.");
  }
  const keyBase64 = btoa(
    String.fromCharCode(...new Uint8Array(exportedKey)),
  );
  env = {
    OVERPASS_URL: "https://overpass.example.test/api",
    PHOTON_URL: "https://photon.example.test",
    ALLOWED_ORIGINS: "https://lokestays.example.test",
    FIREBASE_PROJECT_ID: "lokestays-test",
    FIREBASE_SERVICE_ACCOUNT_EMAIL: "worker@example.test",
    FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY:
      `-----BEGIN PRIVATE KEY-----\n${keyBase64}\n-----END PRIVATE KEY-----`,
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("approved property location persistence", () => {
  it.each([
    ["latitude", 95],
    ["longitude", 181],
  ] as const)("rejects invalid %s before geocoding", async (coordinate, value) => {
    stubFirestore([
      firestoreDocument({
        [coordinate]: value,
      }),
    ]);

    await expect(
      getApprovedPropertyLocationForBackfill(
        env,
        { uid: "admin-1", isAdmin: true },
        "property-1",
      ),
    ).rejects.toMatchObject({ status: 422 });
  });

  it("reports scan candidates, invalid records, and already-normalized records", async () => {
    const firestoreLocation = (
      fields: Record<string, unknown>,
    ) => ({ mapValue: { fields } });
    const scanDocument = (
      propertyId: string,
      status: string,
      locationFields?: Record<string, unknown>,
    ) => ({
      name: `projects/lokestays-test/databases/(default)/documents/propertyDrafts/${propertyId}`,
      fields: {
        status: { stringValue: status },
        ...(locationFields
          ? { location: firestoreLocation(locationFields) }
          : {}),
      },
    });
    const normalizedFields = {
      latitude: { doubleValue: 7.05 },
      longitude: { doubleValue: 38.47 },
      address: { stringValue: "Hawassa, Ethiopia" },
      city: { stringValue: "Hawassa" },
      cityId: { stringValue: normalizedLocation.cityId },
      neighborhood: { stringValue: "" },
      country: { stringValue: "Ethiopia" },
      countryCode: { stringValue: "ET" },
      geographicProvider: { stringValue: "openstreetmap" },
      cityAreaId: {
        integerValue: String(normalizedLocation.cityAreaId),
      },
      featureOsmType: { nullValue: null },
      featureOsmId: { nullValue: null },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = input instanceof URL ? input : new URL(String(input));
        if (url.hostname === "oauth2.googleapis.com") {
          return new Response(
            JSON.stringify({
              access_token: "test-access-token",
              expires_in: 3_600,
            }),
            { status: 200 },
          );
        }
        return new Response(
          JSON.stringify({
            documents: [
              scanDocument("legacy-property", "approved", {
                latitude: { doubleValue: 7.05 },
                longitude: { doubleValue: 38.47 },
                address: { stringValue: "Hawassa, Ethiopia" },
                city: { stringValue: "Hawassa" },
              }),
              scanDocument("bad-coordinate", "approved", {
                latitude: { doubleValue: 95 },
                longitude: { doubleValue: 38.47 },
              }),
              scanDocument("missing-location", "approved"),
              scanDocument("normalized-property", "approved", normalizedFields),
              scanDocument("draft-property", "draft"),
            ],
          }),
          { status: 200 },
        );
      }),
    );

    const result = await scanApprovedLocationCandidates(env);
    expect(result).toMatchObject({
      propertyIds: ["legacy-property"],
      nextPageToken: null,
      scannedDocuments: 5,
      approvedPropertiesScanned: 4,
      alreadyNormalizedPropertyIds: ["normalized-property"],
      skippedProperties: [
        { propertyId: "bad-coordinate", reason: "invalid_coordinates" },
        { propertyId: "missing-location", reason: "missing_location" },
      ],
    });
    expect(result.propertyValidationIssues).toHaveLength(1);
    expect(result.propertyValidationIssues[0]).toMatchObject({
      propertyId: "legacy-property",
    });
    expect(result.propertyValidationIssues[0]?.issues).toEqual(
      expect.arrayContaining([
        { path: "cityId", code: "invalid_type" },
        { path: "country", code: "invalid_type" },
        { path: "countryCode", code: "invalid_value" },
      ]),
    );
    expect(
      result.skippedProperties[0]?.validationIssues,
    ).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: "latitude" }),
    ]));
  });

  it("returns the original updateTime with backfill coordinates", async () => {
    stubFirestore([firestoreDocument()]);

    await expect(
      getApprovedPropertyLocationForBackfill(
        env,
        { uid: "admin-1", isAdmin: true },
        "property-1",
      ),
    ).resolves.toEqual({
      status: "needs_backfill",
      latitude: 7.05,
      longitude: 38.47,
      updateTime: originalUpdateTime,
    });
  });

  it("rejects non-admin users before accessing Firestore", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      persistApprovedPropertyLocation(
        env,
        { uid: "host-1", isAdmin: false },
        "property-1",
        originalUpdateTime,
        normalizedLocation,
      ),
    ).rejects.toMatchObject({ status: 403 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects properties that are no longer approved", async () => {
    const { patchUrls } = stubFirestore([
      firestoreDocument({ status: "draft" }),
    ]);

    await expect(
      persistApprovedPropertyLocation(
        env,
        { uid: "admin-1", isAdmin: true },
        "property-1",
        originalUpdateTime,
        normalizedLocation,
      ),
    ).rejects.toMatchObject({ status: 409 });
    expect(patchUrls).toHaveLength(0);
  });

  it("rejects already-normalized locations", async () => {
    const { patchUrls } = stubFirestore([
      firestoreDocument({ normalized: true }),
    ]);

    await expect(
      persistApprovedPropertyLocation(
        env,
        { uid: "admin-1", isAdmin: true },
        "property-1",
        originalUpdateTime,
        normalizedLocation,
      ),
    ).rejects.toMatchObject({ status: 409 });
    expect(patchUrls).toHaveLength(0);
  });

  it("rejects a changed updateTime even when coordinates are unchanged", async () => {
    const { patchUrls } = stubFirestore([
      firestoreDocument({
        updateTime: "2026-12-01T10:01:00.000000Z",
      }),
    ]);

    await expect(
      persistApprovedPropertyLocation(
        env,
        { uid: "admin-1", isAdmin: true },
        "property-1",
        originalUpdateTime,
        normalizedLocation,
      ),
    ).rejects.toMatchObject({ status: 409 });
    expect(patchUrls).toHaveLength(0);
  });

  it("rejects changed coordinates", async () => {
    const { patchUrls } = stubFirestore([
      firestoreDocument({ latitude: 7.06 }),
    ]);

    await expect(
      persistApprovedPropertyLocation(
        env,
        { uid: "admin-1", isAdmin: true },
        "property-1",
        originalUpdateTime,
        normalizedLocation,
      ),
    ).rejects.toMatchObject({ status: 409 });
    expect(patchUrls).toHaveLength(0);
  });

  it("rejects locations that fail canonical boundary validation", async () => {
    const { patchUrls } = stubFirestore([firestoreDocument()]);

    await expect(
      persistApprovedPropertyLocation(
        env,
        { uid: "admin-1", isAdmin: true },
        "property-1",
        originalUpdateTime,
        {
          ...normalizedLocation,
          cityId: "osm:area:123",
        },
      ),
    ).rejects.toMatchObject({ status: 422 });
    expect(patchUrls).toHaveLength(0);
  });

  it("persists when updateTime is unchanged and uses it as the PATCH precondition", async () => {
    const { patchUrls, patchBodies } = stubFirestore([
      firestoreDocument(),
      firestoreDocument(),
      firestoreDocument({
        normalized: true,
        updateTime: "2026-12-01T10:00:01.000000Z",
      }),
    ]);
    const firstCheck = await getApprovedPropertyLocationForBackfill(
      env,
      { uid: "admin-1", isAdmin: true },
      "property-1",
    );
    expect(firstCheck.status).toBe("needs_backfill");
    if (firstCheck.status !== "needs_backfill") {
      throw new Error("Expected a property requiring backfill.");
    }

    await persistApprovedPropertyLocation(
      env,
      { uid: "admin-1", isAdmin: true },
      "property-1",
      firstCheck.updateTime,
      normalizedLocation,
    );

    expect(patchUrls).toHaveLength(1);
    expect(
      patchUrls[0]?.searchParams.get("currentDocument.updateTime"),
    ).toBe(originalUpdateTime);
    expect(patchBodies[0]).toMatchObject({
      fields: {
        location: {
          mapValue: {
            fields: {
              cityAreaId: {
                integerValue: String(normalizedLocation.cityAreaId),
              },
              cityId: { stringValue: normalizedLocation.cityId },
              country: { stringValue: normalizedLocation.country },
              countryCode: { stringValue: "ET" },
              featureOsmId: { integerValue: "123" },
              featureOsmType: { nullValue: null },
              geographicProvider: { stringValue: "openstreetmap" },
            },
          },
        },
      },
    });
  });

  it("does not report success when the Firestore read-back is not normalized", async () => {
    const { patchUrls } = stubFirestore([
      firestoreDocument(),
      firestoreDocument({
        updateTime: "2026-12-01T10:00:01.000000Z",
      }),
    ]);

    await expect(
      persistApprovedPropertyLocation(
        env,
        { uid: "admin-1", isAdmin: true },
        "property-1",
        originalUpdateTime,
        normalizedLocation,
      ),
    ).rejects.toMatchObject({
      name: "FirestoreServiceError",
      code: "readback_location_mismatch",
      status: 502,
    });
    expect(patchUrls).toHaveLength(1);
  });

  it("detects a concurrent location edit during Firestore read-back", async () => {
    const { patchUrls } = stubFirestore([
      firestoreDocument(),
      firestoreDocument({
        normalized: true,
        featureOsmId: 456,
        updateTime: "2026-12-01T10:00:01.000000Z",
      }),
    ]);

    await expect(
      persistApprovedPropertyLocation(
        env,
        { uid: "admin-1", isAdmin: true },
        "property-1",
        originalUpdateTime,
        normalizedLocation,
      ),
    ).rejects.toMatchObject({
      name: "FirestoreServiceError",
      code: "readback_location_mismatch",
      status: 502,
    });
    expect(patchUrls).toHaveLength(1);
  });

  it.each([409, 412])(
    "converts Firestore HTTP %i precondition conflicts to a 409 service error",
    async (status) => {
      const { patchUrls } = stubFirestore(
        [firestoreDocument()],
        status,
      );

      await expect(
        persistApprovedPropertyLocation(
          env,
          { uid: "admin-1", isAdmin: true },
          "property-1",
          originalUpdateTime,
          normalizedLocation,
        ),
      ).rejects.toMatchObject({
        name: "FirestoreServiceError",
        status: 409,
      });
      expect(patchUrls).toHaveLength(1);
    },
  );

  it("keeps host location changes restricted to the owner and draft status", async () => {
    const { patchUrls } = stubFirestore([
      firestoreDocument({ status: "approved" }),
    ]);

    await expect(
      persistPropertyLocation(
        env,
        { uid: "host-1", isAdmin: false },
        "property-1",
        normalizedLocation,
      ),
    ).rejects.toMatchObject({ status: 409 });
    expect(patchUrls).toHaveLength(0);
  });

  it("rejects host location changes by a non-owner", async () => {
    const { patchUrls } = stubFirestore([
      firestoreDocument({ status: "draft" }),
    ]);

    await expect(
      persistPropertyLocation(
        env,
        { uid: "different-host", isAdmin: false },
        "property-1",
        normalizedLocation,
      ),
    ).rejects.toMatchObject({ status: 403 });
    expect(patchUrls).toHaveLength(0);
  });
});
