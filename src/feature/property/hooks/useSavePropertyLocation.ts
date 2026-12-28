import { useMutation, useQueryClient } from "@tanstack/react-query";
import { savePropertyLocation } from "../api/location.client";
import type { ReverseGeocodingRequest } from "../types/location.types";

export function useSavePropertyLocation(propertyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (coordinates: ReverseGeocodingRequest) =>
      savePropertyLocation(propertyId, coordinates),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["propertyDrafts"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["locations"],
      });
    },
  });
}
