import { z } from "zod";
import { recentlyViewedCollectionSchema,
         recentlyViewedSchema} from "../schema/recentlyViewedSchema";

export type RecentlyViewed = z.infer<typeof recentlyViewedSchema>;
export type RecentlyViewedCollection = z.infer<typeof recentlyViewedCollectionSchema>;