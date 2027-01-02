import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  DocumentData,
  QueryConstraint,
  QueryDocumentSnapshot
} from "firebase/firestore";
import {
  getProperties,
  getPropertyById,
  getPropertyCollections,
  getRecentlyViewedProperties
} from "../../api/properties.api";
import { buildPropertyCityCollections } from "../../utils/propertyCollections.utils";
import type { Properties } from "../../schema/propertiesSchema";
interface MockDocRecord {
  id: string;
  data: DocumentData;
  exists?: boolean;
}
const firestoreState = vi.hoisted(() => ({
  getDocQueue: [] as MockDocRecord[],
  getDocsQueue: [] as MockDocRecord[][],
  lastQueryConstraints: [] as QueryConstraint[],
  lastCollectionName: "",
  lastDocRef: null as { collectionName: string; id: string } | null,
}));
vi.mock("@/lib/firebase/firestore", () => ({
  db: { __brand: "mock-firestore-db" },
}));
vi.mock("firebase/firestore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("firebase/firestore")>();
  return {
    ...actual,
    collection: vi.fn((_db: unknown, collectionName: string) => {
      firestoreState.lastCollectionName = collectionName;
      return { __type: "collection", collectionName };
    }),
    doc: vi.fn((_db: unknown, collectionName: string, id: string) => {
      const ref = { __type: "doc", collectionName, id };
      firestoreState.lastDocRef = ref;
      return ref;
    }),
    where: vi.fn((field: string, op: string, value: unknown) => ({
      __type: "where",
      field,
      op,
      value,
    })),
    orderBy: vi.fn((field: string, direction: "asc" | "desc" = "asc") => ({
      __type: "orderBy",
      field,
      direction,
    })),
    limit: vi.fn((count: number) => ({ __type: "limit", count })),
    startAfter: vi.fn((cursor: unknown) => ({ __type: "startAfter", cursor })),
    documentId: vi.fn(() => "__name__"),
    query: vi.fn((source: unknown, ...constraints: QueryConstraint[]) => {
      firestoreState.lastQueryConstraints = constraints;
      return { __type: "query", source, constraints };
    }),
    getDoc: vi.fn(async (ref: { collectionName: string; id: string }) => {
      const next = firestoreState.getDocQueue.shift();
      if (!next || next.exists === false) {
        return {
          id: ref.id,
          exists: () => false,
          data: () => undefined,
        };
      }
      return {
        id: next.id,
        exists: () => true,
        data: () => next.data,
      };
    }),
    getDocs: vi.fn(async () => {
      const batch = firestoreState.getDocsQueue.shift() ?? [];
      const docs = batch.map((item) => ({
        id: item.id,
        exists: () => true,
        data: () => item.data,
      }));
      return { docs };
    }),
  };
});
vi.mock("../../utils/propertyCollections.utils", () => ({
  buildPropertyCityCollections: vi.fn((items: Properties[]) =>
    items.map((item) => ({
      city: item.location?.city ?? "Unknown",
      count: 1,
      propertyIds: [item.id],
    })),
  ),
}));
const createPropertyDoc = (
  id: string,
  overrides: Partial<DocumentData> = {},
): MockDocRecord => {
  const now = new Date("2026-01-01T00:00:00.000Z");
  const overrideLocation =
    overrides.location && typeof overrides.location === "object"
      ? (overrides.location as DocumentData)
      : undefined;
  const city =
    typeof overrides.city === "string"
      ? overrides.city
      : typeof overrideLocation?.city === "string"
        ? overrideLocation.city
        : "Addis Ababa";
  return {
    id,
    exists: true,
    data: {
      hostId: "host-1",
      structure: "apartment",
      privacyType: "entire_place",
      location: {
        latitude: 9.0,
        longitude: 38.76,
        address: "Bole Medhanialem, Addis Ababa",
        city,
        neighborhood: "Bole",
        country: "Ethiopia",
        countryCode: "ET",
        ...overrideLocation,
      },
      guestCapacity: 2,
      bedrooms: 1,
      beds: 1,
      bathrooms: 1,
      amenities: ["wifi"],
      roomAmenities: ["air_conditioning"],
      photos: [
        {
          id: `photo-${id}`,
          url: "https://example.com/photo.jpg",
          publicId: `lokestays/properties/${id}/cover`,
          width: 1200,
          height: 800,
          format: "jpg",
          bytes: 245_000,
          position: 0,
        },
      ],
      pricePerNight: 3500,
      currency: "ETB",
      paymentProvider: "telebirr",
      paymentAccount: "0911000000",
      currentStep: "published",
      status: "approved",
      isGuestFavorite: false,
      submittedAt: now,
      createdAt: now,
      updatedAt: now,
      ...overrides,
    },
  };
};

const createCursor = (id: string): QueryDocumentSnapshot<DocumentData> =>
  ({ id }) as unknown as QueryDocumentSnapshot<DocumentData>;
describe("properties.api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    firestoreState.getDocQueue.length = 0;
    firestoreState.getDocsQueue.length = 0;
    firestoreState.lastQueryConstraints = [];
    firestoreState.lastCollectionName = "";
    firestoreState.lastDocRef = null;
  });
  describe("getPropertyById", () => {
    it("throws on empty or whitespace-only propertyId", async () => {
      await expect(getPropertyById("   ")).rejects.toThrow(
        "Property ID is required.",
      );
    });
   it("returns null when the property document does not exist", async () => {
      firestoreState.getDocQueue.push({
        id: "missing-id",
        data: {},
        exists: false,
      });
   const result = await getPropertyById("  missing-id  ");
   expect(result).toBeNull();
   expect(firestoreState.lastDocRef).toEqual({
        __type: "doc",
        collectionName: "propertyDrafts",
        id: "missing-id",
      });
    });
    it("returns null when property status is not approved", async () => {
      firestoreState.getDocQueue.push(
        createPropertyDoc("prop-draft", { status: "draft" }),
      );
      const result = await getPropertyById("prop-draft");
      expect(result).toBeNull();
      expect(firestoreState.getDocQueue).toHaveLength(0);
    });
    it("returns approved property hydrated with valid host profile", async () => {
      firestoreState.getDocQueue.push(
        createPropertyDoc("prop-1", { hostId: " host-42 " }),
        {
          id: "host-42",
          exists: true,
          data: { fullName: "  Selamawit Bekele  " },
        },
      );
      const result = await getPropertyById("prop-1");
      expect(result).toMatchObject({
        id: "prop-1",
        status: "approved",
        host: {
          id: "host-42",
          fullName: "Selamawit Bekele",
        },
      });
    });
    it("degrades gracefully to host: null when host profile is missing or invalid", async () => {
      firestoreState.getDocQueue.push(
        createPropertyDoc("prop-2", { hostId: "host-missing" }),
        { id: "host-missing", exists: false, data: {} },
      );
        const result = await getPropertyById("prop-2");
        expect(result?.host).toBeNull();
    });
    it("throws when property document fails schema validation", async () => {
      firestoreState.getDocQueue.push(
        createPropertyDoc("prop-bad", { pricePerNight: "invalid" }),
      );
        await expect(getPropertyById("prop-bad")).rejects.toThrow(
        "Invalid property document: prop-bad",
      );
    });
  });
  describe("getProperties", () => {
    it("rejects invalid pageSize boundaries", async () => {
      await expect(getProperties({ pageSize: 0 })).rejects.toThrow(
        "Page size must be between 1 and 50.",
      );
      await expect(getProperties({ pageSize: 51 })).rejects.toThrow(
        "Page size must be between 1 and 50.",
      );
      await expect(getProperties({ pageSize: 2.5 })).rejects.toThrow(
        "Page size must be between 1 and 50.",
      );
    });
    it("slices to pageSize, sets hasMore=true, and returns lastDocument", async () => {
      firestoreState.getDocsQueue.push([
        createPropertyDoc("p-1"),
        createPropertyDoc("p-2"),
        createPropertyDoc("p-3"),
      ]);
      const page = await getProperties({ pageSize: 2 });
      expect(page.hasMore).toBe(true);
      expect(page.properties.map((p) => p.id)).toEqual(["p-1", "p-2"]);
      expect(page.lastDocument?.id).toBe("p-2");
      expect(firestoreState.lastQueryConstraints).toContainEqual({
        __type: "limit",
        count: 3,
      });
    });
    it("forwards startAfter cursor and reports hasMore=false on final page", async () => {
      const cursor = createCursor("p-2");
      firestoreState.getDocsQueue.push([createPropertyDoc("p-3")]);
      const page = await getProperties({ cursor, pageSize: 2 });
      expect(page.hasMore).toBe(false);
      expect(page.properties.map((p) => p.id)).toEqual(["p-3"]);
      expect(page.lastDocument?.id).toBe("p-3");
      expect(firestoreState.lastQueryConstraints).toContainEqual({
        __type: "startAfter",
        cursor,
      });
    });
  });
   describe("getPropertyCollections", () => {
     it("skips invalid documents without aborting the collection build", async () => {
       const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
       firestoreState.getDocsQueue.push([
         createPropertyDoc("bad-location", {
           location: {
             latitude: "invalid",
             address: "Private address that must not be logged",
           },
         }),
         createPropertyDoc("valid-property"),
       ]);

       await expect(getPropertyCollections()).resolves.toHaveLength(1);
       expect(buildPropertyCityCollections).toHaveBeenCalledWith(
         expect.arrayContaining([
           expect.objectContaining({ id: "valid-property" }),
         ]),
       );
       expect(
         vi.mocked(buildPropertyCityCollections).mock.calls.at(-1)?.[0],
       ).toHaveLength(1);
       expect(JSON.stringify(warn.mock.calls)).not.toContain(
         "Private address",
       );
       expect(JSON.stringify(warn.mock.calls)).not.toContain("bad-location");
     });

    it("paginates across 100-doc batches until a partial page terminates", async () => {
      const fullPage = Array.from({ length: 100 }, (_, i) =>
        createPropertyDoc(`city-a-${i}`, {
          location: {
            latitude: 9.0,
            longitude: 38.76,
            address: "Bole Medhanialem, Addis Ababa",
            city: "Addis Ababa",
            country: "Ethiopia",
            countryCode: "ET",
          },
        }),
      );
      const finalPage = [
        createPropertyDoc("city-b-1", {
          location: {
            latitude: 7.06,
            longitude: 38.47,
            address: "Lake View Road, Hawassa",
            city: "Hawassa",
            country: "Ethiopia",
            countryCode: "ET",
          },
        }),
      ];
      firestoreState.getDocsQueue.push(fullPage, finalPage);
      const collections = await getPropertyCollections();
      expect(collections).toHaveLength(101);
      expect(buildPropertyCityCollections).toHaveBeenCalledTimes(1);
      expect(
        vi.mocked(buildPropertyCityCollections).mock.calls[0]?.[0],
      ).toHaveLength(101);
    });
  });
  describe("getRecentlyViewedProperties", () => {
    it("returns [] immediately without querying Firestore when given []", async () => {
      const result = await getRecentlyViewedProperties([]);
      expect(result).toEqual([]);
      expect(firestoreState.lastCollectionName).toBe("");
    });
    it("throws on blank IDs or more than 10 IDs", async () => {
      await expect(getRecentlyViewedProperties(["  "])).rejects.toThrow();
      const elevenIds = Array.from({ length: 11 }, (_, i) => `id-${i}`);
      await expect(getRecentlyViewedProperties(elevenIds)).rejects.toThrow();
    });
    it("deduplicates IDs and preserves requested order while omitting missing docs", async () => {
      firestoreState.getDocsQueue.push([
        createPropertyDoc("prop-c"),
        createPropertyDoc("prop-a"),
      ]);
     const result = await getRecentlyViewedProperties([
        "prop-a",
        "prop-missing",
        "prop-a",
        "prop-c",
      ]);
      expect(result.map((p) => p.id)).toEqual(["prop-a", "prop-c"]);
      expect(firestoreState.lastQueryConstraints).toContainEqual({
        __type: "where",
        field: "__name__",
        op: "in",
        value: ["prop-a", "prop-missing", "prop-c"],
      });
    });
  });
});