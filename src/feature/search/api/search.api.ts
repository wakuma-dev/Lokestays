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
import { getDestinationCityNames } from "../utils/destination.utils";

// ==========================================
// TYPES
// ==========================================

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
  destination?: string;
  cursor?: QueryDocumentSnapshot<DocumentData>;
}

export interface PropertySearchPage {
  properties: PropertyListing[];
  nextCursor?: QueryDocumentSnapshot<DocumentData>;
}

// ==========================================
// CONSTANTS
// ==========================================

const PAGE_SIZE = 24;

// ==========================================
// DATA VALIDATION
// ==========================================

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

// ==========================================
// PROPERTY MAPPER
// ==========================================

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

// ==========================================
// SEARCH PROPERTIES
// ==========================================

export async function searchProperties({
  destination,
  cursor,
}: SearchPropertiesParams = {}): Promise<PropertySearchPage> {
  const destinationCityNames = getDestinationCityNames(destination);

  const constraints: QueryConstraint[] = [
    where("status", "==", "approved"),
  ];

  // Destination filtering
  if (destinationCityNames.length === 1) {
    constraints.push(where("location.city", "==", destinationCityNames[0]));
  } else if (destinationCityNames.length > 1) {
    constraints.push(where("location.city", "in", destinationCityNames));
  }

  // Stable pagination ordering
  constraints.push(
    orderBy("createdAt", "desc"),
  );

  // Cursor pagination
  if (cursor) {
    constraints.push(startAfter(cursor));
  }

  constraints.push(limit(PAGE_SIZE));

  // Correct collection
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