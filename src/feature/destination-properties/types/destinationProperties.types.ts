import type {
  DocumentData,
  QueryDocumentSnapshot,
} from "firebase/firestore";

import type { Properties } from "@/feature/properties/types/properties.types";
export const DESTINATION_PAGE_SIZE = 6;
export interface GetDestinationPropertiesParams {
  destination: string;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
  pageSize?: number;
}

export interface GetDestinationPropertiesResponse {
  properties: Properties[];
  lastDocument: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}