import { z } from "zod";
export const recentlyViewedSchema = z.object({
   propertyId: z.string().min(1, {message: "Property ID is required"}),
   imageUrl: z.string().url("Invalid image url"),
   viewedAt: z.number().int().nonnegative()
});
export const recentlyViewedCollectionSchema = z.array(recentlyViewedSchema);
