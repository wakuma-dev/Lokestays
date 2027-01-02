export const PLACE_CATEGORIES = [
  "attraction",
  "nature",
  "shopping",
  "restaurant",
  "transportation",
] as const;
export type PlaceCategory =
  (typeof PLACE_CATEGORIES)[number];
export interface Coordinates {
  latitude: number;
  longitude: number;
}
export interface GeocodingRequest {
  query: string;
  limit: number;
}
export interface ReverseGeocodingRequest extends Coordinates {}
export interface GeocodingFeature {
  id: string;
  name: string;
  city: string | null;
  district: string | null;
  neighborhood: string | null;
  region: string | null;
  country: string | null;
  countryCode: string | null;
  coordinates: Coordinates;
  osmType: "N" | "W" | "R" | null;
  osmId: number | null;
}
import type { z } from "zod";
import type { normalizedPropertyLocationSchema } from "../schema/location.schema";
export type NormalizedPropertyLocation = z.infer<
  typeof normalizedPropertyLocationSchema
>;
export type LocationResolution =
  | {
      status: "resolved";
      location: NormalizedPropertyLocation;
    }
  | {
      status: "unresolved";
      reason:
        | "outside_ethiopia"
        | "country_unconfirmed"
        | "country_name_missing"
        | "no_reverse_geocode"
        | "city_boundary_missing"
        | "ambiguous_city_boundary"
        | "normalized_location_invalid";
      coordinates: Coordinates;
    };
export interface GeocodingResponse {
  locations: GeocodingFeature[];
  total: number;
}
export interface LocationProvider {
  searchLocations(
    request: GeocodingRequest,
  ): Promise<GeocodingResponse>;

  reverseGeocode(
    request: ReverseGeocodingRequest,
  ): Promise<GeocodingFeature | null>;
}
export interface NearbyPlace {
  id: string;
  name: string;
  category: PlaceCategory;
  latitude: number;
  longitude: number;
  distanceMeters: number;
}
export interface NearbyPlacesRequest extends Coordinates {
  radiusMeters: number;
}
export interface NearbyPlacesResponse {
  places: NearbyPlace[];
  total: number;
}
export interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: Coordinates;
  tags?: Record<string, string>;
}
export interface OverpassResponse {
  elements: OverpassElement[];
}
export interface Env {
  OVERPASS_URL: string;
  PHOTON_URL: string;
  ALLOWED_ORIGINS: string;
}