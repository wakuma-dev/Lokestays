import { describe, expect, it } from "vitest";
import { isNormalizedFirestoreLocation } from "./firestore.service";

const normalizedLocation = {
  latitude: { doubleValue: 7.05 },
  longitude: { doubleValue: 38.47 },
  address: { stringValue: "Hawassa, Ethiopia" },
  city: { stringValue: "Hawassa" },
  cityId: { stringValue: "osm:area:3600000020" },
  neighborhood: { stringValue: "" },
  country: { stringValue: "Ethiopia" },
  countryCode: { stringValue: "ET" },
  geographicProvider: { stringValue: "openstreetmap" },
  cityAreaId: { integerValue: "3600000020" },
  featureOsmType: { nullValue: null },
  featureOsmId: { integerValue: "123" },
};

describe("isNormalizedFirestoreLocation", () => {
  it("accepts verified location metadata with nullable OSM feature type", () => {
    expect(isNormalizedFirestoreLocation(normalizedLocation)).toBe(true);
  });

  it("rejects legacy locations that lack canonical city metadata", () => {
    expect(
      isNormalizedFirestoreLocation({
        ...normalizedLocation,
        cityId: undefined,
      }),
    ).toBe(false);
  });

  it("rejects city IDs that do not match their boundary IDs", () => {
    expect(
      isNormalizedFirestoreLocation({
        ...normalizedLocation,
        cityId: { stringValue: "osm:area:123" },
      }),
    ).toBe(false);
  });

  it("accepts a nullable OSM feature ID required by the normalized schema", () => {
    expect(
      isNormalizedFirestoreLocation({
        ...normalizedLocation,
        featureOsmId: { nullValue: null },
      }),
    ).toBe(true);
  });

  it("rejects an omitted OSM feature ID", () => {
    const { featureOsmId: _featureOsmId, ...withoutFeatureId } =
      normalizedLocation;
    expect(isNormalizedFirestoreLocation(withoutFeatureId)).toBe(false);
  });
});
