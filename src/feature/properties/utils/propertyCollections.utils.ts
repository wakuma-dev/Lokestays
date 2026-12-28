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

      const diagnostic = {
        propertyId: property.id,
        location,
        issues: result.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
          code: issue.code,
        })),
      };

      console.error(
        "PROPERTY LOCATION VALIDATION FAILED:\n",
        JSON.stringify(diagnostic, null, 2),
      );

      continue;
    }

    const normalizedLocation = result.data;
    const cityId = normalizedLocation.cityId;

    const group = cityGroups.get(cityId) ?? [];

    group.push(property);

    cityGroups.set(cityId, group);
  }

  if (invalidLocationCount > 0) {
    console.warn(
      `${invalidLocationCount} approved properties have unnormalized locations.`,
    );
  }

  const collections: PropertyCityCollection[] = [];

  let titleIndex = 0;

  // Build city collections.
  for (const [cityId, cityProperties] of cityGroups) {
    if (cityProperties.length < MIN_PROPERTIES_PER_COLLECTION) {
      continue;
    }

    const firstProperty = cityProperties[0];
    const city = firstProperty?.location?.city.trim();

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