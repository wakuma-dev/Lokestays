import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  recentlyViewedCollectionSchema,
  type RecentlyViewed,
  type RecentlyViewedCollection,
} from "@/feature/recently-viewed";

const MAX_RECENTLY_VIEWED = 10;
const STORAGE_VERSION = 1;

interface RecentlyViewedState {
  recentlyViewed: RecentlyViewedCollection;

  addRecentlyViewed: (property: Omit<RecentlyViewed, "viewedAt">) => void;
  removeRecentlyViewed: (propertyId: string) => void;
  clearRecentlyViewed: () => void;
}

export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set) => ({
      recentlyViewed: [],

      addRecentlyViewed: (property) => {
        set((state) => {
          const newProperty: RecentlyViewed = {
            ...property,
            viewedAt: Date.now(),
          };

          const updatedProperties = [
            newProperty,
            ...state.recentlyViewed.filter(
              (item) => item.propertyId !== property.propertyId,
            ),
          ].slice(0, MAX_RECENTLY_VIEWED);

          return {
            recentlyViewed: updatedProperties,
          };
        });
      },

      removeRecentlyViewed: (propertyId) => {
        set((state) => ({
          recentlyViewed: state.recentlyViewed.filter(
            (item) => item.propertyId !== propertyId,
          ),
        }));
      },

      clearRecentlyViewed: () => {
        set({ recentlyViewed: [] });
      },
    }),
    {
      name: "lokestays-recently-viewed",
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => localStorage),

      // Validate persisted data before hydrating Zustand.
      merge: (persistedState, currentState) => {
        if (
          typeof persistedState !== "object" ||
          persistedState === null ||
          !("recentlyViewed" in persistedState)
        ) {
          return currentState;
        }

        const result = recentlyViewedCollectionSchema.safeParse(
          persistedState.recentlyViewed,
        );

        if (!result.success) {
          return currentState;
        }

        return {
          ...currentState,
          recentlyViewed: result.data
            .sort((a, b) => b.viewedAt - a.viewedAt)
            .slice(0, MAX_RECENTLY_VIEWED),
        };
      },
    },
  ),
);