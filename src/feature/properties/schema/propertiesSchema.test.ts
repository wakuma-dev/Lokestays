import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import {
  normalizedPropertyLocationSchema,
  propertiesSchema,
} from "./propertiesSchema";

describe("property location migration compatibility", () => {
  it("continues to parse legacy property documents without city identifiers", () => {
    const timestamp = Timestamp.fromDate(new Date("2025-01-01T00:00:00Z"));
    const result = propertiesSchema.safeParse({
      id: "legacy-property",
      hostId: "host-1",
      structure: null,
      privacyType: null,
      location: {
        latitude: 7.05,
        longitude: 38.47,
        address: "Hawassa, Ethiopia",
        city: "Hawassa",
        neighborhood: "Hawassa Town",
      },
      guestCapacity: 1,
      bedrooms: 0,
      beds: 0,
      bathrooms: 0,
      amenities: [],
      roomAmenities: [],
      photos: [],
      pricePerNight: 0,
      currency: "ETB",
      currentStep: "location",
      status: "draft",
      submittedAt: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.location?.cityId).toBeUndefined();
    }
  });

  it("accepts only canonical area identifiers for normalized locations", () => {
    const location = {
      latitude: 9.035,
      longitude: 38.746,
      address: "Addis Ketema, Addis Ababa, Ethiopia",
      city: "Addis Ababa",
      cityId: "osm:area:3600000020",
      neighborhood: "Addis Ketema",
      district: null,
      region: null,
      country: "Ethiopia",
      countryCode: "ET",
      geographicProvider: "openstreetmap",
      cityAreaId: 3_600_000_020,
      featureOsmType: "N",
      featureOsmId: 123,
    };

    expect(normalizedPropertyLocationSchema.safeParse(location).success)
      .toBe(true);
    expect(
      normalizedPropertyLocationSchema.safeParse({
        ...location,
        cityId: "osm:N:123",
      }).success,
    ).toBe(false);
    expect(
      normalizedPropertyLocationSchema.safeParse({
        ...location,
        featureOsmId: undefined,
      }).success,
    ).toBe(false);
    expect(
      normalizedPropertyLocationSchema.safeParse({
        ...location,
        latitude: 91,
      }).success,
    ).toBe(false);
    expect(
      normalizedPropertyLocationSchema.safeParse({
        ...location,
        featureOsmId: null,
      }).success,
    ).toBe(true);
  });
});
