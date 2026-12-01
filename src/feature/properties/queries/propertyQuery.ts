import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getProperties, getPropertyById, type GetPropertiesResponse} from "../api/properties.api";
import type { QueryDocumentSnapshot, DocumentData } from "firebase/firestore";
const PROPERTIES_QUERY_KEY = ["propertyDrafts"] as const;
const PAGE_SIZE = 12;
const PROPERTY_LOAD_TIMEOUT_MS = 20_000;

class PropertyLoadTimeoutError extends Error {
  constructor() {
    super(
      "Could not reach Firestore while loading this property. Check your connection and Firebase setup, then try again.",
    );
    this.name = "PropertyLoadTimeoutError";
  }
}

function getPropertyWithTimeout(
  propertyId: string,
): Promise<Awaited<ReturnType<typeof getPropertyById>>> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(
      () => reject(new PropertyLoadTimeoutError()),
      PROPERTY_LOAD_TIMEOUT_MS,
    );
  });

  return Promise.race([
    getPropertyById(propertyId),
    timeout,
  ]).finally(() => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
  });
}

interface UsePropertyQueryParams {
  propertyId: string;
}
export function usePropertyQuery({propertyId}: UsePropertyQueryParams){
    const normalizedId = propertyId.trim();
    return useQuery({
      queryKey: ["propertyDrafts", "details", normalizedId],
      queryFn: () => getPropertyWithTimeout(normalizedId),
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 10,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) =>
        !(error instanceof PropertyLoadTimeoutError) &&
        failureCount < 2,
    })
}
export function usePropertiesQuery() {
  return useInfiniteQuery<
    GetPropertiesResponse,
    Error,
    {
      pages: GetPropertiesResponse[];
      pageParams: (QueryDocumentSnapshot<DocumentData> | null)[];
    },
    typeof PROPERTIES_QUERY_KEY,
    QueryDocumentSnapshot<DocumentData> | null
  >({
    queryKey: PROPERTIES_QUERY_KEY,

    queryFn: ({ pageParam }) =>
      getProperties({
        cursor: pageParam,
        pageSize: PAGE_SIZE,
      }),

    initialPageParam: null,

    getNextPageParam: (lastPage) =>
      lastPage.hasMore
        ? lastPage.lastDocument
        : undefined,

    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    retry: 2,
  });
}