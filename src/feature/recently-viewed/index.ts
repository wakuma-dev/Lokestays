export { recentlyViewedCollectionSchema, 
         recentlyViewedSchema} from "./schema/recentlyViewedSchema";
export type { RecentlyViewed, 
             RecentlyViewedCollection } from "./types/recentlyViewed.types";
export { useRecentlyViewedStore } from "./store/recentlyViewedStore";
export { useRecentlyViewed } from "./hooks/use-recently-viewed"