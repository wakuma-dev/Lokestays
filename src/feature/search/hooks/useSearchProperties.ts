import { useInfiniteQuery } from "@tanstack/react-query";
import type {
  DocumentData,
  QueryDocumentSnapshot,
} from "firebase/firestore";
import { searchProperties } from "../api/search.api";
import { canonicalizeDestination } from "../utils/destination.utils";
import { useCityIdentity } from "@/feature/property/queries/photonQueries";
type UseSearchPropertiesParams = {
  destination?: string;
};
export function useSearchProperties({
  destination,
}: UseSearchPropertiesParams = {}) {
  const normalizedDestination = canonicalizeDestination(destination) ?? "";
  const cityIdentity = useCityIdentity(normalizedDestination);
  const propertiesQuery = useInfiniteQuery({
    queryKey: [
      "properties",
      "search",
      normalizedDestination,
    ],
    initialPageParam:
      undefined as QueryDocumentSnapshot<DocumentData> | undefined,
    queryFn: ({ pageParam }) => {
      if (normalizedDestination && !cityIdentity.data?.cityId) {
        throw new Error("Destination city could not be resolved.");
      }
      return searchProperties({
        cityId: cityIdentity.data?.cityId,
        cursor: pageParam,
      });
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    retry: 1,
    enabled:
      normalizedDestination.length === 0 ||
      cityIdentity.isSuccess,
  });
  return {
    ...propertiesQuery,
    isPending:
      !cityIdentity.isError &&
      (propertiesQuery.isPending ||
        (normalizedDestination.length > 0 && cityIdentity.isPending)),
    isError: propertiesQuery.isError || cityIdentity.isError,
    error: cityIdentity.error ?? propertiesQuery.error,
  };
}