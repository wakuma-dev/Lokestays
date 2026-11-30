import { z } from "zod";
export const PLACE_CATEGORIES = [
  "attraction",
  "nature",
  "shopping",
  "restaurant",
  "transportation",
] as const;
export const coordinatesSchema = z.object({
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
});
export const nearbyPlaceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.enum(PLACE_CATEGORIES),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  distanceMeters: z.number().finite().nonnegative(),
});

export const nearbyPlacesRequestSchema = coordinatesSchema.extend({
  radiusMeters: z.number().int().min(100).max(5000),
});

export const nearbyPlacesResponseSchema = z.object({
  places: z.array(nearbyPlaceSchema).max(30),
  total: z.number().int().nonnegative(),
});

export type NearbyPlaceResponse = z.infer<
  typeof nearbyPlaceSchema>;

export type NearbyPlacesApiResponse = z.infer<
  typeof nearbyPlacesResponseSchema>;