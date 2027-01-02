import { z } from "zod";

export const propertyLocationSchema = z.object({
  latitude: z.number().min(-90, "Latitude must be >= -90").max(90, "Latitude must be <= 90"),
  longitude: z.number().min(-180, "Longitude must be >= -180").max(180, "Longitude must be <= 180"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  city: z.string().min(2, "City is required"),
  cityId: z.string().trim().min(1).optional(),
  neighborhood: z.string().nullable().optional().transform((value) => value ?? ""),
  country: z.string().trim().optional(),
  countryCode: z.string().trim().length(2).optional(),
  district: z.string().nullable().optional(),
  region: z.string().nullable().optional(),
  geographicProvider: z.literal("openstreetmap").optional(),
  cityAreaId: z.number().int().positive().optional(),
  featureOsmType: z.enum(["N", "W", "R"]).nullable().optional(),
  featureOsmId: z.number().int().positive().nullable().optional(),
});

export const normalizedPropertyLocationSchema =
  propertyLocationSchema.extend({
    cityId: z.string().regex(/^osm:area:[1-9]\d*$/),
    country: z.string().trim().min(1),
    countryCode: z.literal("ET"),
    geographicProvider: z.literal("openstreetmap"),
    cityAreaId: z.number().int().positive(),
    featureOsmType: z.enum(["N", "W", "R"]).nullable(),
    featureOsmId: z.number().int().positive().nullable(),
  }).refine(
    (location) =>
      location.cityId === `osm:area:${location.cityAreaId}`,
    "City identity must match its OpenStreetMap boundary.",
  );
