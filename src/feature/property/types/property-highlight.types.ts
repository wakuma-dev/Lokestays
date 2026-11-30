import type { Timestamp } from "firebase/firestore";

export const HIGHLIGHT_CATEGORIES = [
  "attraction",
  "nature",
  "shopping",
  "restaurant",
  "transportation",
] as const;

export type HighlightCategory =
  (typeof HIGHLIGHT_CATEGORIES)[number];

export interface LocationHighlight {
  id: string;
  title: string;
  description: string;

  place: {
    id: string;
    name: string;
    category: HighlightCategory;
    latitude: number;
    longitude: number;
  };

  distanceMeters: number;
  source: "openstreetmap";
  verified: boolean;
}

export interface PropertyHighlights {
  propertyId: string;
  locationHighlights: LocationHighlight[];
  generatedAt: Timestamp;
  updatedAt: Timestamp;
}