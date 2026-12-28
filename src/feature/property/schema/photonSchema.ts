import { z } from "zod";
const photonPropertiesSchema = z.object({
  osm_id: z.number().int().positive().optional(),
  osm_type: z.enum(["N", "W", "R"]).optional(),
  name: z.string().optional(),
  country: z.string().optional(),
  countrycode: z.string().optional(),
  state: z.string().optional(),
  county: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  locality: z.string().optional(),
  suburb: z.string().optional(),
  neighbourhood: z.string().optional(),
  street: z.string().optional(),
  postcode: z.string().optional(),
});
const photonGeometrySchema = z.object({
  type: z.literal("Point"),
  coordinates: z.tuple([
    z.number().finite().min(-180).max(180),
    z.number().finite().min(-90).max(90),
  ]),
});
export const photonFeatureSchema = z.object({
  type: z.literal("Feature"),
  properties: photonPropertiesSchema,
  geometry: photonGeometrySchema,
});
export const photonResponseSchema = z.object({
  type: z.literal("FeatureCollection"),
  features: z.array(photonFeatureSchema),
});
export type PhotonFeature = z.infer<
  typeof photonFeatureSchema>;
export type PhotonResponse = z.infer<
  typeof photonResponseSchema>;