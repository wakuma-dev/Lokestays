import { getDocs,
         collection,
         where, 
         limit,
         query,
         orderBy,
         startAfter,
         documentId,
 } from "firebase/firestore";
import { db } from "@/lib/firebase/firestore";
import {
  normalizedPropertyLocationSchema,
  propertiesSchema,
} from "@/feature/properties/schema/propertiesSchema";
import type { Properties } from "@/feature/properties/schema/propertiesSchema";
import { type GetDestinationPropertiesParams, 
        type GetDestinationPropertiesResponse,
        DESTINATION_PAGE_SIZE
} from "../types/destinationProperties.types";
const PROPERTIES_COLLECTION = "propertyDrafts";
export async function getDestinationProperties({
    cityId,
    cursor = null,
    pageSize = DESTINATION_PAGE_SIZE,
}: GetDestinationPropertiesParams): Promise<GetDestinationPropertiesResponse> {
    const normalizedCityId = cityId.trim();
    if(!normalizedCityId){
     throw new Error("Destination city identity is required");
      }
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100
  ) {
    throw new Error("Page size must be between 1 and 100.");
  }
  const constraints = [
    where("status", "==", "approved"),
      where("location.cityId", "==", normalizedCityId),
    orderBy("createdAt", "desc"),
    orderBy(documentId(), "desc"),
    ...(cursor ? [startAfter(cursor)] : []),
    limit(pageSize + 1),
  ];
  const propertiesQuery = query(
    collection(db, PROPERTIES_COLLECTION),
    ...constraints
  );
  const snapshot = await getDocs(propertiesQuery);
  const hasMore = snapshot.docs.length > pageSize;
  const documents = snapshot.docs.slice(0, pageSize);
  const properties: Properties[] = [];
  let invalidCount = 0;
  const issueCounts = new Map<string, number>();
  const recordIssues = (
    issues: ReadonlyArray<{ path: PropertyKey[]; code: string }>,
  ) => {
    for (const issue of issues) {
      const key = `${issue.path.join(".") || "<root>"}:${issue.code}`;
      issueCounts.set(key, (issueCounts.get(key) ?? 0) + 1);
    }
  };
  for (const document of documents) {
    const result = propertiesSchema.safeParse({
      ...document.data(),
      id: document.id,
    });
    if (!result.success) {
      invalidCount++;
      recordIssues(result.error.issues);
      continue;
    }
    if (!result.data.location) {
      invalidCount++;
      recordIssues([{ path: ["location"], code: "invalid_type" }]);
      continue;
    }
    const locationResult = normalizedPropertyLocationSchema.safeParse(
      result.data.location,
    );
    if (!locationResult.success) {
      invalidCount++;
      recordIssues(locationResult.error.issues);
      continue;
    }
    if (locationResult.data.cityId !== normalizedCityId) {
      invalidCount++;
      recordIssues([{ path: ["location", "cityId"], code: "custom" }]);
      continue;
    }
    properties.push(result.data);
  }
  if (invalidCount > 0) {
    console.warn("Skipped invalid destination properties.", {
      count: invalidCount,
      issueCounts: Object.fromEntries(issueCounts),
    });
  }
  return {
    properties,
    lastDocument: documents.at(-1) ?? null,
    hasMore,
  };
}