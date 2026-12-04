import {
  getDocs,
  collection,
  doc,
  getDoc,
  where,
  query,
  orderBy,
  limit,
  startAfter,
  documentId,
  type QueryDocumentSnapshot,
  type DocumentData,
} from "firebase/firestore";
import { z } from "zod";
import { db } from "@/lib/firebase/firestore";
import {
  propertiesSchema,
  propertiesWithHostSchema,
  propertyHostSchema,
  type Properties,
  type PropertiesWithHost,
} from "../schema/propertiesSchema";

const PROPERTIES_COLLECTION = "propertyDrafts";
const PUBLIC_HOST_COLLECTION = "publicHostProfiles";

const PAGE_SIZE = 12;
const recentlyViewedPropertyIdsSchema = z
  .array(z.string().trim().min(1, "Property ID is required"))
  .max(10, "Maximum 10 recently viewed properties allowed");

export interface GetPropertiesParams {
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
  pageSize?: number;
}

export interface GetPropertiesResponse {
  properties: Properties[];
  lastDocument: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

type PropertyHost = PropertiesWithHost["host"];

// ============================================
// PROPERTY VALIDATION
// ============================================

function parseProperty(
  id: string,
  data: DocumentData,
): Properties {
  const result = propertiesSchema.safeParse({
    ...data,
    id,
  });

  if (!result.success) {
    console.error("PROPERTY VALIDATION FAILED:", {
      propertyId: id,
      errors: result.error.issues,
    });

    throw new Error(`Invalid property document: ${id}`);
  }

  return result.data;
}

// ============================================
// PUBLIC HOST PROFILE
// ============================================

async function getPropertyHost(
  hostId: string,
): Promise<PropertyHost> {
  const normalizedHostId = hostId.trim();

  if (!normalizedHostId) {
    return null;
  }

  const hostRef = doc(
    db,
    PUBLIC_HOST_COLLECTION,
    normalizedHostId,
  );

  const hostSnapshot = await getDoc(hostRef);

  if (!hostSnapshot.exists()) {
    return null;
  }

  const hostData = hostSnapshot.data();

  const fullName =
    typeof hostData.fullName === "string"
      ? hostData.fullName.trim()
      : "";

  if (!fullName) {
    return null;
  }

  const hostResult = propertyHostSchema.safeParse({
    id: hostSnapshot.id,
    uid: hostData.uid,
    fullName,
  });

  if (!hostResult.success) {
    console.error("HOST PROFILE VALIDATION FAILED:", {
      hostId: normalizedHostId,
      errors: hostResult.error.issues,
    });

    return null;
  }

  return hostResult.data;
}

// ============================================
// PROPERTY WITH HOST
// ============================================

async function getPropertyWithHost(
  id: string,
  data: DocumentData,
): Promise<PropertiesWithHost> {
  const property = parseProperty(id, data);

  const host = await getPropertyHost(property.hostId);

  return propertiesWithHostSchema.parse({
    ...property,
    host,
  });
}

// ============================================
// GET PROPERTY BY ID
// ============================================

export async function getPropertyById(
  propertyId: string,
): Promise<PropertiesWithHost | null> {
  const normalizedId = propertyId.trim();

  if (!normalizedId) {
    throw new Error("Property ID is required.");
  }

  const propertyRef = doc(
    db,
    PROPERTIES_COLLECTION,
    normalizedId,
  );

  const snapshot = await getDoc(propertyRef);

  if (!snapshot.exists()) {
    return null;
  }

  const property = parseProperty(
    snapshot.id,
    snapshot.data(),
  );

  if (property.status !== "approved") {
    return null;
  }

  return getPropertyWithHost(
    snapshot.id,
    snapshot.data(),
  );
}

// ============================================
// GET PROPERTIES WITH PAGINATION
// ============================================

export async function getProperties({
  cursor = null,
  pageSize = PAGE_SIZE,
}: GetPropertiesParams = {}): Promise<GetPropertiesResponse> {
  if (
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 50
  ) {
    throw new Error(
      "Page size must be between 1 and 50.",
    );
  }

  const constraints = [
    where("status", "==", "approved"),
    orderBy("createdAt", "desc"),
    orderBy(documentId(), "desc"),
    ...(cursor ? [startAfter(cursor)] : []),
    limit(pageSize + 1),
  ];

  const propertiesQuery = query(
    collection(db, PROPERTIES_COLLECTION),
    ...constraints,
  );

  const snapshot = await getDocs(propertiesQuery);

  const hasMore = snapshot.docs.length > pageSize;

  const documents = snapshot.docs.slice(0, pageSize);

  const properties = documents.map((document) =>
    parseProperty(
      document.id,
      document.data(),
    ),
  );

  return {
    properties,
    lastDocument: documents.at(-1) ?? null,
    hasMore,
  };
}
export async function getRecentlyViewedProperties(propertyIds: readonly string[]): Promise<Properties[]>{
  const validatedIds = recentlyViewedPropertyIdsSchema.parse(propertyIds);

  // Remove duplicate IDs while preserving their original order.
  const uniqueIds = [...new Set(validatedIds)];

  if (uniqueIds.length === 0) {
    return [];
  }

  const propertiesQuery = query(
    collection(db, PROPERTIES_COLLECTION),
    where("status", "==", "approved"),
    where(documentId(), "in", uniqueIds),
  );

  const snapshot = await getDocs(propertiesQuery);

  // Validate every returned Firestore document.
  const properties = snapshot.docs.map((document) =>
    parseProperty(document.id, document.data()),
  );

  // Firestore does not guarantee that "in" query results
  // follow the order of the supplied document IDs.
  const propertiesById = new Map(
    properties.map((property) => [property.id, property]),
  );

  // Restore recently viewed order and exclude missing/unapproved properties.
  return uniqueIds.flatMap((propertyId) => {
    const property = propertiesById.get(propertyId);

    return property ? [property] : [];
  });
}