import { create } from "zustand";

export interface DestinationFilterValues {
  amenities: string[];
  minBedrooms: number | null;
  guestFavorite: boolean;
}

interface DestinationFiltersState {
  filters: DestinationFilterValues;
  setFilters: (filters: DestinationFilterValues) => void;
}

const initialFilters: DestinationFilterValues = {
  amenities: [],
  minBedrooms: null,
  guestFavorite: false,
};

export const useDestinationFiltersStore = create<DestinationFiltersState>(
  (set) => ({
    filters: initialFilters,
    setFilters: (filters) => set({ filters }),
  }),
);
