import { useDebounce } from "../hooks/useDebounce";
import { useQuery } from "@tanstack/react-query";

import {
  searchLocations,
  reverseGeocode,
  resolveLocation,
  resolveCityIdentity,
} from "../api/location.client";

import type {
  GeocodingResponse,
  LocationResolution,
  ReverseGeocodingRequest,
} from "../types/location.types";

export const locationQueryKeys = {
  all: ["locations"] as const,

  search: (query: string) =>
    [...locationQueryKeys.all, "search", query] as const,

  reverse: (latitude: number, longitude: number) =>
    [...locationQueryKeys.all, "reverse", latitude, longitude] as const,

  resolve: (latitude: number, longitude: number) =>
    [...locationQueryKeys.all, "resolve", latitude, longitude] as const,

  city: (query: string) =>
    [...locationQueryKeys.all, "city", query] as const,
};

const SEARCH_MIN_LENGTH = 2;
const SEARCH_DEBOUNCE_MS = 350;
const SEARCH_STALE_TIME = 5 * 60 * 1000;
const REVERSE_STALE_TIME = 24 * 60 * 60 * 1000;

export function useLocationSearch(query: string) {
  const normalizedQuery = useDebounce(
    query.trim().replace(/\s+/g, " "),
    SEARCH_DEBOUNCE_MS,
  );

  return useQuery<GeocodingResponse>({
    queryKey: locationQueryKeys.search(normalizedQuery),

    queryFn: ({ signal }) =>
      searchLocations(
        { query: normalizedQuery, limit: 5 },
        signal,
      ),

    enabled: normalizedQuery.length >= SEARCH_MIN_LENGTH,

    staleTime: SEARCH_STALE_TIME,
    gcTime: 30 * 60 * 1000,

    retry: (failureCount, error) =>
      error instanceof Error &&
      "status" in error &&
      typeof error.status === "number" &&
      [400, 429, 502].includes(error.status)
        ? false
        : failureCount < 1,
  });
}

export function useCityIdentity(query: string) {
  const normalizedQuery = query.trim().replace(/\s+/g, " ");
  return useQuery({
    queryKey: locationQueryKeys.city(normalizedQuery),
    queryFn: ({ signal }) =>
      resolveCityIdentity(normalizedQuery, signal),
    enabled: normalizedQuery.length >= SEARCH_MIN_LENGTH,
    staleTime: REVERSE_STALE_TIME,
    gcTime: 24 * 60 * 60 * 1000,
    retry: (failureCount, error) =>
      error instanceof Error &&
      "status" in error &&
      typeof error.status === "number" &&
      [400, 422, 429].includes(error.status)
        ? false
        : failureCount < 1,
  });
}

export function useReverseGeocode(
  coordinates: ReverseGeocodingRequest | null,
) {
  const latitude = coordinates?.latitude ?? null;
  const longitude = coordinates?.longitude ?? null;

  return useQuery({
    queryKey:
      latitude !== null && longitude !== null
        ? locationQueryKeys.reverse(latitude, longitude)
        : [...locationQueryKeys.all, "reverse", null],

    queryFn: ({ signal }) => {
      if (latitude === null || longitude === null) {
        throw new Error("Coordinates are required.");
      }

      return reverseGeocode(
        { latitude, longitude },
        signal,
      );
    },

    enabled: latitude !== null && longitude !== null,

    staleTime: REVERSE_STALE_TIME,
    gcTime: 24 * 60 * 60 * 1000,

    retry: 1,
  });
}

export function useLocationResolution(
  coordinates: ReverseGeocodingRequest | null,
) {
  const latitude = useDebounce(
    coordinates?.latitude ?? null,
    SEARCH_DEBOUNCE_MS,
  );
  const longitude = useDebounce(
    coordinates?.longitude ?? null,
    SEARCH_DEBOUNCE_MS,
  );

  const query = useQuery<LocationResolution>({
    queryKey:
      latitude !== null && longitude !== null
        ? locationQueryKeys.resolve(latitude, longitude)
        : [...locationQueryKeys.all, "resolve", null],
    queryFn: ({ signal }) => {
      if (latitude === null || longitude === null) {
        throw new Error("Coordinates are required.");
      }
      return resolveLocation(
        { latitude, longitude },
        signal,
      );
    },
    enabled: latitude !== null && longitude !== null,
    staleTime: REVERSE_STALE_TIME,
    gcTime: 24 * 60 * 60 * 1000,
    retry: (failureCount, error) =>
      error instanceof Error &&
      "status" in error &&
      typeof error.status === "number" &&
      [400, 422, 429].includes(error.status)
        ? false
        : failureCount < 1,
  });
  return {
    ...query,
    isForCurrentCoordinates:
      coordinates !== null &&
      latitude === coordinates.latitude &&
      longitude === coordinates.longitude,
  };
}