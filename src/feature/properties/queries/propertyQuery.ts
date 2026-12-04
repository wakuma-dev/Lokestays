import {
  useInfiniteQuery,
  useQuery,
  type InfiniteData,
} from "@tanstack/react-query";
import {
  getProperties,
  getPropertyById,
  type GetPropertiesResponse,
  getRecentlyViewedProperties
} from "../api/properties.api";

import type {
  QueryDocumentSnapshot,
  DocumentData,
} from "firebase/firestore";

// ============================================
// QUERY CONFIGURATION
// ============================================

const PROPERTIES_QUERY_KEY = ["propertyDrafts"] as const;
const RECENTLY_VIEWED_QUERY_KEY = [
  ...PROPERTIES_QUERY_KEY,
  "recently-viewed",
] as const;
const DEFAULT_PAGE_SIZE = 12;

const PROPERTY_LOAD_TIMEOUT_MS = 20_000;

const QUERY_STALE_TIME_MS = 1000 * 60 * 5;

const QUERY_GC_TIME_MS = 1000 * 60 * 10;

// ============================================
// ERROR HANDLING
// ============================================

class PropertyLoadTimeoutError extends Error {
  constructor() {
    super(
      "Could not reach Firestore while loading this property. Check your connection and try again.",
    );

    this.name = "PropertyLoadTimeoutError";
  }
}

function getFirebaseErrorCode(error: unknown): string | null {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }

  return null;
}

function shouldRetryQuery(
  failureCount: number,
  error: Error,
): boolean {
  if (failureCount >= 2) {
    return false;
  }

  if (error instanceof PropertyLoadTimeoutError) {
    return false;
  }

  const errorCode = getFirebaseErrorCode(error);

  // Permanent authorization and validation failures.
  if (
    errorCode === "permission-denied" ||
    errorCode === "unauthenticated" ||
    errorCode === "not-found" ||
    errorCode === "invalid-argument"
  ) {
    return false;
  }

  return true;
}

// ============================================
// PROPERTY FETCH WITH TIMEOUT
// ============================================

function getPropertyWithTimeout(
  propertyId: string,
): Promise<Awaited<ReturnType<typeof getPropertyById>>> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new PropertyLoadTimeoutError());
    }, PROPERTY_LOAD_TIMEOUT_MS);
  });

  return Promise.race([
    getPropertyById(propertyId),
    timeoutPromise,
  ]).finally(() => {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  });
}

// ============================================
// PROPERTY DETAILS QUERY
// ============================================

interface UsePropertyQueryParams {
  propertyId: string;
}

export function usePropertyQuery({
  propertyId,
}: UsePropertyQueryParams) {
  const normalizedId = propertyId.trim();

  return useQuery({
    queryKey: [
      ...PROPERTIES_QUERY_KEY,
      "details",
      normalizedId,
    ],

    queryFn: () => getPropertyWithTimeout(normalizedId),

    enabled: normalizedId.length > 0,

    staleTime: QUERY_STALE_TIME_MS,

    gcTime: QUERY_GC_TIME_MS,

    refetchOnWindowFocus: false,

    retry: shouldRetryQuery,
  });
}

// ============================================
// INFINITE PROPERTIES QUERY
// ============================================

type PropertyCursor = QueryDocumentSnapshot<DocumentData> | null;

interface PropertiesPageParams {
  pageParam: PropertyCursor;
}

export function usePropertiesQuery(
  pageSize: number = DEFAULT_PAGE_SIZE,
) {
  return useInfiniteQuery<
    GetPropertiesResponse,
    Error,
    InfiniteData<GetPropertiesResponse, PropertyCursor>,
    typeof PROPERTIES_QUERY_KEY,
    PropertyCursor
  >({
    queryKey: PROPERTIES_QUERY_KEY,

    queryFn: ({ pageParam }: PropertiesPageParams) =>
      getProperties({
        cursor: pageParam,
        pageSize,
      }),

    initialPageParam: null,

    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore) {
        return undefined;
      }

      return lastPage.lastDocument;
    },

    staleTime: QUERY_STALE_TIME_MS,

    gcTime: QUERY_GC_TIME_MS,

    refetchOnWindowFocus: false,

    retry: shouldRetryQuery,
  });
}

// ============================================
// RECENTLY VIEWED PROPERTIES QUERY
// ============================================

export function useRecentlyViewedPropertiesQuery(
  propertyIds: readonly string[],
) {
  // Normalize IDs and preserve their viewing order.
  const normalizedIds = [
    ...new Set(
      propertyIds
        .map((propertyId) => propertyId.trim())
        .filter((propertyId) => propertyId.length > 0),
    ),
  ].slice(0, 10);

  return useQuery({
    queryKey: [
      ...RECENTLY_VIEWED_QUERY_KEY,
      normalizedIds,
    ],

    queryFn: () => getRecentlyViewedProperties(normalizedIds),

    enabled: normalizedIds.length > 0,

    staleTime: QUERY_STALE_TIME_MS,

    gcTime: QUERY_GC_TIME_MS,

    refetchOnWindowFocus: false,

    retry: shouldRetryQuery,
  });
}