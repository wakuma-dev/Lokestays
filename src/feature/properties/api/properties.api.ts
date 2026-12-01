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
import { db } from "@/lib/firebase/firestore";
import {
  propertiesSchema,
  propertiesWithHostSchema,
  propertyHostSchema,
  type Properties,
  type PropertiesWithHost,
} from "../schema/propertiesSchema";
const PROPERTIES_COLLECTION = "propertyDrafts";
const PAGE_SIZE = 12;
const HOST_QUERY_BATCH_SIZE = 30;
export interface GetPropertiesParams {
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
  pageSize?: number;
}
export interface GetPropertiesResponse {
  properties: Properties[];
  lastDocument: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}
async function getPropertyHosts(
  hostIds: string[],
): Promise<Map<string, {
  id: string;
  fullName: string;
}>> {
  const uniqueHostIds = [
    ...new Set(
      hostIds
        .map((hostId) => hostId.trim())
        .filter(Boolean),
    ),
  ];

  const hostBatches: string[][] = [];

  for (
    let index = 0;
    index < uniqueHostIds.length;
    index += HOST_QUERY_BATCH_SIZE
  ) {
    hostBatches.push(
      uniqueHostIds.slice(
        index,
        index + HOST_QUERY_BATCH_SIZE,
      ),
    );
  }

  const hostSnapshots = await Promise.all(
    hostBatches.map((hostBatch) => {
      const hostsByDocumentIdQuery = query(
        collection(db, "users"),
        where(documentId(), "in", hostBatch),
      );

      const hostsByUidQuery = query(
        collection(db, "users"),
        where("uid", "in", hostBatch),
      );

      return Promise.all([
        getDocs(hostsByDocumentIdQuery),
        getDocs(hostsByUidQuery),
      ]);
    }),
  );

  const hostsById = new Map<string, {
    id: string;
    fullName: string;
  }>();

  for (const batchSnapshots of hostSnapshots) {
    for (const snapshot of batchSnapshots) {
      for (const hostDocument of snapshot.docs) {
        const data = hostDocument.data();
        const email =
          typeof data.email === "string"
            ? data.email.trim()
            : "";
        const fullName =
          typeof data.fullName === "string" && data.fullName.trim()
            ? data.fullName.trim()
            : typeof data.displayName === "string" && data.displayName.trim()
              ? data.displayName.trim()
              : typeof data.name === "string" && data.name.trim()
                ? data.name.trim()
                : email.includes("@")
                  ? email.split("@")[0]
                  : hostDocument.id;

        const validatedHost = propertyHostSchema.parse({
          ...data,
          id: hostDocument.id,
          fullName,
        });

        hostsById.set(hostDocument.id, validatedHost);

        if (typeof data.uid === "string" && data.uid.trim()) {
          hostsById.set(data.uid.trim(), validatedHost);
        }
      }
    }
  }

  return hostsById;
}
export async function getProperty(
  propertyId: string,
): Promise<PropertiesWithHost | null> {
  const normalizedPropertyId = propertyId.trim();

  if (!normalizedPropertyId) {
    throw new Error("Property Id is required.");
  }

  const propertyDocument = await getDoc(
    doc(db, "propertyDrafts", normalizedPropertyId),
  );

  if (!propertyDocument.exists()) {
    return null;
  }

  const parsedProperty = propertiesSchema.parse({
    ...propertyDocument.data(),
    id: propertyDocument.id,
  });
  const hostsById = await getPropertyHosts([parsedProperty.hostId]);

  return propertiesWithHostSchema.parse({
    ...parsedProperty,
    host: hostsById.get(parsedProperty.hostId) ?? null,
  });
}

function parseProperty(
  id: string,
  data: DocumentData,
): Properties {
  const result =  propertiesSchema.safeParse({
    ...data,
    id,
  });
    if (!result.success) {
    console.error("PROPERTY VALIDATION FAILED:", {
      propertyId: id,
      errors: result.error.issues,
      firestoreData: data,
    });

    throw new Error(`Invalid property document: ${id}`);
  }

  return result.data;
}

export async function getProperties({
  cursor = null,
  pageSize = PAGE_SIZE,
}: GetPropertiesParams = {}): Promise<GetPropertiesResponse> {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50) {
    throw new Error("Page size must be between 1 and 50.");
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
    parseProperty(document.id, document.data()),
  );

  return {
    properties,
    lastDocument: documents.at(-1) ?? null,
    hasMore,
  };
}

export async function getPropertyById(
  propertyId: string,
): Promise<PropertiesWithHost | null> {
  if (!propertyId.trim()) {
    throw new Error("Property ID is required.");
  }

  const propertyRef = doc(
    db,
    PROPERTIES_COLLECTION,
    propertyId,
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

  const hostsById = await getPropertyHosts([property.hostId]);

  return propertiesWithHostSchema.parse({
    ...property,
    host: hostsById.get(property.hostId) ?? null,
  });
}