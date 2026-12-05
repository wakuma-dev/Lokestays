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
import { propertiesSchema } from "@/feature/properties/schema/propertiesSchema";
import { type GetDestinationPropertiesParams, 
        type GetDestinationPropertiesResponse,
        DESTINATION_PAGE_SIZE
} from "../types/destinationProperties.types";

const PROPERTIES_COLLECTION = "propertyDrafts";

export async function getDestinationProperties({
    destination,
    cursor = null,
    pageSize = DESTINATION_PAGE_SIZE,
}: GetDestinationPropertiesParams): Promise<GetDestinationPropertiesResponse> {
    const normalizedDestination = destination.trim();
    if(!normalizedDestination){
     throw new Error("Destination is required");
      }
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100
  ) {
    throw new Error("Page size must be between 1 and 100.");
  }
  const constraints = [
    where("status", "==", "approved"),
    where("location.city", "==", normalizedDestination),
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

  const properties = documents.map((document) => {
  const result = propertiesSchema.safeParse({
      ...document.data(),
      id: document.id,
    });

    if (!result.success) {
      console.error("DESTINATION PROPERTY VALIDATION FAILED:", {
        propertyId: document.id,
        errors: result.error.issues,
      });
       throw new Error(`Invalid destination property document: ${document.id}`,);
    }

    return result.data;
  });

  return {
    properties,
    lastDocument: documents.at(-1) ?? null,
    hasMore,
  };
}

