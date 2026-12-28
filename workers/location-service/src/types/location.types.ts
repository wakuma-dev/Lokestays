export const PLACE_CATEGORIES = [
  "attraction",
  "nature",
  "shopping",
  "restaurant",
  "transportation",
] as const;
export type PlaceCategory = (typeof PLACE_CATEGORIES)[number];
export interface Coordinates {
  latitude: number;
  longitude: number;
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
export interface OverpassCenter {
  lat: number;
  lon: number;
}
export interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: OverpassCenter;
  tags?: Record<string, string>;
}
export interface OverpassResponse {
  elements: OverpassElement[];
}
export interface Env {
  OVERPASS_URL: string;
  PHOTON_URL: string;
  ALLOWED_ORIGINS: string;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_SERVICE_ACCOUNT_EMAIL: string;
  FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY: string;
}