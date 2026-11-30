import { useQuery } from "@tanstack/react-query";
import { fetchNearbyPlaces, LocationApiError } from "../api/nearby-places.api";
import type { Coordinates } from "../types/location.types";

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
        throw new Error("Property coordinates are required.");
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
    retry: false
  });
}