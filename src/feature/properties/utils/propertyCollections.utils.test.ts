import { Timestamp } from "firebase/firestore";
import { describe, expect, it } from "vitest";
import { buildPropertyCityCollections } from "./propertyCollections.utils";
import type { Properties } from "../schema/propertiesSchema";

function createApprovedProperty(
  id: string,
  neighborhood: string,
): Properties {
  const timestamp = Timestamp.fromDate(
    new Date("2025-01-01T00:00:00Z"),
  );
  return {
    id,
    hostId: "host-1",
    structure: null,
    privacyType: null,
    location: {
      latitude: 7.05,
      longitude: 38.47,
      address: `${neighborhood}, Hawassa, Ethiopia`,
      city: "Hawassa",
      cityId: "osm:area:3600000020",
      neighborhood,
      country: "Ethiopia",
      countryCode: "ET",
      district: null,
      region: null,
      geographicProvider: "openstreetmap",
      cityAreaId: 3_600_000_020,
      featureOsmType: null,
      featureOsmId: null,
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
    status: "approved",
    submittedAt: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

describe("buildPropertyCityCollections", () => {
  it("groups neighborhoods by canonical city ID and preserves the threshold", () => {
    const properties = [
      ...Array.from({ length: 4 }, (_, index) =>
        createApprovedProperty(`hawassa-town-${index}`, "Hawassa Town"),
      ),
      ...Array.from({ length: 3 }, (_, index) =>
        createApprovedProperty(`hawassa-${index}`, "Hawassa"),
      ),
    ];

    const collections = buildPropertyCityCollections(properties);

    expect(collections).toHaveLength(1);
    expect(collections[0]).toMatchObject({
      id: "osm:area:3600000020",
      city: "Hawassa",
      properties: expect.arrayContaining([
        expect.objectContaining({ id: "hawassa-town-0" }),
        expect.objectContaining({ id: "hawassa-0" }),
      ]),
    });
    expect(collections[0]?.properties).toHaveLength(7);
  });

  it("does not include a city collection below the minimum count", () => {
    const properties = Array.from({ length: 6 }, (_, index) =>
      createApprovedProperty(`hawassa-${index}`, "Hawassa"),
    );

    expect(buildPropertyCityCollections(properties)).toEqual([]);
  });
});
