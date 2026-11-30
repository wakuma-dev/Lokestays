import { useQuery } from "@tanstack/react-query";
import type { Coordinates } from "../types/location.types";
import { fetchNearbyPlaces } from "../api/nearby-places.api";

interface UseNearbyPlacesOptions {
  coordinates: Coordinates | null;
  radiusMeters?: number;
  enabled?: boolean;
}

export function useNearbyPlaces({
  coordinates,
  radiusMeters = 2000,
  enabled = true,
}: UseNearbyPlacesOptions) {
  return useQuery({
    queryKey: [
      "nearby-places",
      coordinates?.latitude ?? null,
      coordinates?.longitude ?? null,
      radiusMeters,
    ],
    queryFn: ({ signal }) => {
      if (!coordinates) {
        throw new Error("Location coordinates are required.");
      }

      return fetchNearbyPlaces(
        {
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
          radiusMeters,
        },
        signal,
      );
    },
    enabled: enabled && coordinates !== null,
    staleTime: 1000 * 60 * 15,
    gcTime: 1000 * 60 * 30,
    retry: (failureCount, error) => {
      if (
        error instanceof Error &&
        "status" in error &&
        (error.status === 400 || error.status === 502)
      ) {
        return false;
      }

      return failureCount < 2;
    },
  });
}