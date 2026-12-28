import { useQuery } from "@tanstack/react-query";
import { getDestinationProperties } from "@/feature/destination-properties";
import { DESTINATION_PAGE_SIZE } from "../types/destinationProperties.types";
import { useCityIdentity } from "@/feature/property/queries/photonQueries";
interface UseDestinationPropertiesParams {
  destination: string;
  cursor?: import("firebase/firestore").QueryDocumentSnapshot<import("firebase/firestore").DocumentData> | null;
}
export const destinationPropertiesKeys = {
  all: ["destination-properties"] as const,
  list: (destination: string, cursorId: string | null) =>
    [
      ...destinationPropertiesKeys.all,
      destination,
      cursorId,
      DESTINATION_PAGE_SIZE,
    ] as const,
};
export function useDestinationProperties({
  destination,
  cursor = null,
}: UseDestinationPropertiesParams) {
  const normalizedDestination = destination.trim();
  const cityIdentity = useCityIdentity(normalizedDestination);
  const propertiesQuery = useQuery({
   queryKey: destinationPropertiesKeys.list(
      normalizedDestination,
      cursor?.id ?? null,
    ),
   queryFn: () => {
      if (!cityIdentity.data?.cityId) {
        throw new Error("Destination city could not be resolved.");
      }
      return getDestinationProperties({
        cityId: cityIdentity.data.cityId,
        cursor,
        pageSize: DESTINATION_PAGE_SIZE,
      });
    },
    enabled:
      normalizedDestination.length > 0 &&
      cityIdentity.isSuccess,
    retry: 2,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false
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