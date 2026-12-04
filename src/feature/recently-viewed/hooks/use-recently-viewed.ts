import { useRecentlyViewedStore } from "../store/recentlyViewedStore";

export function useRecentlyViewed() {
  const recentlyViewed = useRecentlyViewedStore(
    (state) => state.recentlyViewed,
  );

  const addRecentlyViewed = useRecentlyViewedStore(
    (state) => state.addRecentlyViewed,
  );

  const removeRecentlyViewed = useRecentlyViewedStore(
    (state) => state.removeRecentlyViewed,
  );

  const clearRecentlyViewed = useRecentlyViewedStore(
    (state) => state.clearRecentlyViewed,
  );

  return {
    recentlyViewed,
    addRecentlyViewed,
    removeRecentlyViewed,
    clearRecentlyViewed,
    hasRecentlyViewed: recentlyViewed.length > 0,
    recentlyViewedCount: recentlyViewed.length,
  };
}