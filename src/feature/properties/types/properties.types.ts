import { Timestamp } from "firebase/firestore";
export const PROPERTIES_STATUS = [
   "draft",
  "pending",
  "approved",
  "rejected",
] as const;
export type PropertiesStatus = (typeof PROPERTIES_STATUS)[number];
export interface Properties {
  id: string;
  hostId: string;
  structure: string | null;
  privacyType: string | null;
  location: {
    latitude: number;
    longitude: number;
    address: string;
    city: string;
    neighborhood: string;
    cityId?: string;
    country?: string;
    countryCode?: string;
    district?: string | null;
    region?: string | null;
    geographicProvider?: "openstreetmap";
    cityAreaId?: number;
    featureOsmType?: "N" | "W" | "R" | null;
    featureOsmId?: number | null;
  } | null;
  guestCapacity: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  amenities: string[];
  roomAmenities: string[];
  photos: {
    id: string;
    url: string;
    publicId: string;
    width: number;
    height: number;
    format: string;
    bytes: number;
    position: number;
  }[];
  pricePerNight: number;
  currency: "ETB";
  paymentProvider?: "telebirr" | "mpesa" | "cbe" | "awash" | "dashen" | "abyssinia" | null;
  paymentAccount?: string | null;
  currentStep: string;
  status: PropertiesStatus;
  isGuestFavorite?: boolean;
  submittedAt: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}