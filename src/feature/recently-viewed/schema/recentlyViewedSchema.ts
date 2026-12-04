import { z } from "zod";
import { Timestamp } from "firebase/firestore";
export const recentlyViewedSchema = z.object({
   propertyId: z.string().min(1, {message: "Property ID is required"}),
   imageUrl: z.string().url("Invalid image url"),
   viewedAt: z.instanceof(Timestamp)
});
export const recentlyViewedCollectionSchema = z.array(recentlyViewedSchema);
