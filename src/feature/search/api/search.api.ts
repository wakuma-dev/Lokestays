import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
  type QueryConstraint,
} from "firebase/firestore";
import { db } from "@/lib/firebase/firestore";
export interface PropertyListing {
  id: string;
  title?: string;
  city?: string;
  description?: string;
  price?: number;
  bedrooms?: number;
  photos: string[];
}
interface SearchPropertiesParams {
  cityId?: string;
  cursor?: QueryDocumentSnapshot<DocumentData>;
}
export interface PropertySearchPage {
  properties: PropertyListing[];
  nextCursor?: QueryDocumentSnapshot<DocumentData>;
}
const PAGE_SIZE = 24;
function asText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : undefined;
}
function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}
function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}
function asPhotos(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((photo) => {
    if (typeof photo === "string" && photo.trim().length > 0) {
      return [photo];
    }
    if (isRecord(photo)) {
      const url = asText(photo.url);
      return url ? [url] : [];
    }
    return [];
  });
}
function mapProperty(
  document: QueryDocumentSnapshot<DocumentData>,
): PropertyListing {
  const data = document.data();
  const location = isRecord(data.location)
    ? data.location
    : undefined;
  return {
    id: document.id,
    title: asText(data.title),
    city: asText(location?.city),
    description: asText(data.description),
    price: asNumber(data.pricePerNight),
    bedrooms: asNumber(data.bedrooms),
    photos: asPhotos(data.photos),
  };
}
export async function searchProperties({
  cityId,
  cursor,
}: SearchPropertiesParams = {}): Promise<PropertySearchPage> {
  const constraints: QueryConstraint[] = [
    where("status", "==", "approved"),
  ];
  if (cityId) {
    constraints.push(
      where("location.cityId", "==", cityId),
    );
  }
  constraints.push(
    orderBy("createdAt", "desc"),
  );
  if (cursor) {
    constraints.push(startAfter(cursor));
  }
  constraints.push(limit(PAGE_SIZE));
  const propertiesQuery = query(
    collection(db, "propertyDrafts"),
    ...constraints,
  );
  const snapshot = await getDocs(propertiesQuery);
  const properties = snapshot.docs.map(mapProperty);
  const lastDocument = snapshot.docs.at(-1);
  return {
    properties,
    nextCursor:
      snapshot.docs.length === PAGE_SIZE
        ? lastDocument
        : undefined,
  };
}