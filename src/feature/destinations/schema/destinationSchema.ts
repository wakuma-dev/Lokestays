import { z } from "zod";
export const destinationSchema = z.object({
    name: z.string().trim().min(1, {message: "Destination name is required"}),
    slug: z.string().trim().min(1, "Destination slug is required").regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Invalid destination slug",
    ),
    description: z.string().trim().min(1, {message: "Destination description is required"}),
    imageUrl: z.string().trim().min(1, "Destination image is required"),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
});
export const destinationsSchema = z.array(destinationSchema);
export const destinationSlugSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});