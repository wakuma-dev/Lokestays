import { useInfiniteQuery } from "@tanstack/react-query";

import type {
  DocumentData,
  QueryDocumentSnapshot,
} from "firebase/firestore";

import { searchProperties } from "../api/search.api";
import { canonicalizeDestination } from "../utils/destination.utils";

// ==========================================
// TYPES
// ==========================================

type UseSearchPropertiesParams = {
  destination?: string;
};

// ==========================================
// HOOK
// ==========================================

export function useSearchProperties({
  destination,
}: UseSearchPropertiesParams = {}) {
  const normalizedDestination = canonicalizeDestination(destination) ?? "";

  return useInfiniteQuery({
    queryKey: [
      "properties",
      "search",
      normalizedDestination,
    ],

    initialPageParam:
      undefined as QueryDocumentSnapshot<DocumentData> | undefined,

    queryFn: ({ pageParam }) =>
      searchProperties({
        destination: normalizedDestination || undefined,
        cursor: pageParam,
      }),

    getNextPageParam: (lastPage) => lastPage.nextCursor,

    staleTime: 1000 * 60 * 5,

    gcTime: 1000 * 60 * 30,

    retry: 1,
  });
}