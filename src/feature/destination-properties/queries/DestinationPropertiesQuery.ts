import { useQuery } from "@tanstack/react-query";
import { getDestinationProperties } from "@/feature/destination-properties";
import { DESTINATION_PAGE_SIZE } from "../types/destinationProperties.types";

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

  return useQuery({
   queryKey: destinationPropertiesKeys.list(
      normalizedDestination,
      cursor?.id ?? null,
    ),
   queryFn: () =>
      getDestinationProperties({
        destination: normalizedDestination,
        cursor,
        pageSize: DESTINATION_PAGE_SIZE,
      }),
    enabled: normalizedDestination.length > 0,
    retry: 2,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false
  });
}