import {
  normalizedPropertyLocationSchema,
  type Properties,
} from "../schema/propertiesSchema";

const MIN_PROPERTIES_PER_COLLECTION = 7;

export interface PropertyCityCollection {
  id: string;
  title: string;
  city: string;
  neighborhood: null;
  properties: Properties[];
}

export function buildPropertyCityCollections(
  properties: readonly Properties[],
): PropertyCityCollection[] {
  const cityGroups = new Map<string, Properties[]>();
  const cityNames = new Map<string, string>();
  const validationIssueCounts = new Map<string, number>();

  let invalidLocationCount = 0;

  // Group approved properties by their verified canonical city ID.
  for (const property of properties) {
    const location = property.location;

    if (property.status !== "approved" || !location) {
      continue;
    }

    const result = normalizedPropertyLocationSchema.safeParse(location);

    if (!result.success) {
      invalidLocationCount++;
      for (const issue of result.error.issues) {
        const key = `${issue.path.join(".") || "<root>"}:${issue.code}`;
        validationIssueCounts.set(
          key,
          (validationIssueCounts.get(key) ?? 0) + 1,
        );
      }

      continue;
    }

    const normalizedLocation = result.data;
    const cityId = normalizedLocation.cityId;

    const group = cityGroups.get(cityId) ?? [];

    group.push(property);

    cityGroups.set(cityId, group);
    if (!cityNames.has(cityId)) {
      cityNames.set(cityId, normalizedLocation.city);
    }
  }

  if (invalidLocationCount > 0) {
    console.warn(
      "Skipped approved properties with invalid normalized locations.",
      {
        count: invalidLocationCount,
        issueCounts: Object.fromEntries(validationIssueCounts),
      },
    );
  }

  const collections: PropertyCityCollection[] = [];

  let titleIndex = 0;

  // Build city collections.
  for (const [cityId, cityProperties] of cityGroups) {
    if (cityProperties.length < MIN_PROPERTIES_PER_COLLECTION) {
      continue;
    }

    const city = cityNames.get(cityId);

    if (!city) {
      continue;
    }

    const titlePrefix =
      titleIndex % 2 === 0
        ? "Stay in"
        : "Popular homes in";

    collections.push({
      id: cityId,
      title: `${titlePrefix} ${city}`,
      city,
      neighborhood: null,
      properties: cityProperties,
    });

    titleIndex++;
  }

  return collections;
}