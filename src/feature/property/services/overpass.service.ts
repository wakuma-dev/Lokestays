import type { Coordinates, NearbyPlace, PlaceCategory } from "../types/location.types";
import { calculateDistance } from "../utils/distance";
interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: {
    lat: number;
    lon: number;
  };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements: OverpassElement[];
}

const CATEGORY_RULES: ReadonlyArray<{
  category: PlaceCategory;
  matches: ReadonlyArray<readonly [string, string]>;
}> = [
  {
    category: "attraction",
    matches: [
      ["tourism", "museum"],
      ["tourism", "attraction"],
      ["tourism", "viewpoint"],
      ["historic", "monument"],
      ["historic", "castle"],
      ["historic", "archaeological_site"],
    ],
  },
  {
    category: "nature",
    matches: [
      ["leisure", "park"],
      ["natural", "water"],
      ["natural", "peak"],
      ["natural", "wood"],
      ["waterway", "waterfall"],
    ],
  },
  {
    category: "shopping",
    matches: [
      ["shop", "mall"],
      ["shop", "department_store"],
      ["amenity", "marketplace"],
    ],
  },
  {
    category: "restaurant",
    matches: [
      ["amenity", "restaurant"],
      ["amenity", "cafe"],
      ["amenity", "fast_food"],
    ],
  },
  {
    category: "transportation",
    matches: [
      ["aeroway", "aerodrome"],
      ["amenity", "bus_station"],
      ["railway", "station"],
    ],
  },
];

function resolveCategory(
  tags: Record<string, string>,
): PlaceCategory | null {
  for (const rule of CATEGORY_RULES) {
    const matches = rule.matches.some(
      ([key, value]) => tags[key] === value,
    );

    if (matches) {
      return rule.category;
    }
  }

  return null;
}

function resolveCoordinates(
  element: OverpassElement,
): Coordinates | null {
  if (
    typeof element.lat === "number" &&
    typeof element.lon === "number"
  ) {
    return {
      latitude: element.lat,
      longitude: element.lon,
    };
  }

  if (element.center) {
    return {
      latitude: element.center.lat,
      longitude: element.center.lon,
    };
  }

  return null;
}

function buildQuery(
  origin: Coordinates,
  radiusMeters: number,
): string {
  const { latitude, longitude } = origin;

  return `
    [out:json][timeout:20];
    (
      nwr(around:${radiusMeters},${latitude},${longitude})[name][tourism];
      nwr(around:${radiusMeters},${latitude},${longitude})[name][historic];
      nwr(around:${radiusMeters},${latitude},${longitude})[name][leisure=park];
      nwr(around:${radiusMeters},${latitude},${longitude})[name][natural];
      nwr(around:${radiusMeters},${latitude},${longitude})[name][shop];
      nwr(around:${radiusMeters},${latitude},${longitude})[name][amenity~"^(restaurant|cafe|fast_food|marketplace|bus_station)$"];
      nwr(around:${radiusMeters},${latitude},${longitude})[name][aeroway=aerodrome];
      nwr(around:${radiusMeters},${latitude},${longitude})[name][railway=station];
      nwr(around:${radiusMeters},${latitude},${longitude})[name][waterway=waterfall];
    );
    out center tags;
  `;
}

export async function discoverNearbyPlaces(
  origin: Coordinates,
  radiusMeters: number,
  signal: AbortSignal,
  overpassUrl: string,
): Promise<NearbyPlace[]> {
  const query = buildQuery(origin, radiusMeters);

  const response = await fetch(overpassUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Accept": "application/json",
    },
    body: new URLSearchParams({ data: query }),
    signal,
  });

  if (!response.ok) {
    throw new Error(
      `Overpass request failed with status ${response.status}`,
    );
  }

  const data: unknown = await response.json();

  if (
    typeof data !== "object" ||
    data === null ||
    !("elements" in data) ||
    !Array.isArray(data.elements)
  ) {
    throw new Error("Invalid Overpass response");
  }

  const elements = (data as OverpassResponse).elements;

  const places: NearbyPlace[] = [];

  for (const element of elements) {
    if (
      typeof element.id !== "number" ||
      !element.tags ||
      typeof element.tags.name !== "string"
    ) {
      continue;
    }

    const category = resolveCategory(element.tags);
    const coordinates = resolveCoordinates(element);

    if (!category || !coordinates) {
      continue;
    }

    const distanceMeters = calculateDistance(
      origin,
      coordinates,
    );

    if (distanceMeters > radiusMeters) {
      continue;
    }

    places.push({
      id: `${element.type}/${element.id}`,
      name: element.tags.name,
      category,
      ...coordinates,
      distanceMeters: Math.round(distanceMeters),
    });
  }

  const uniquePlaces = new Map<string, NearbyPlace>();

  for (const place of places) {
    uniquePlaces.set(place.id, place);
  }

  return [...uniquePlaces.values()].sort(
    (first, second) =>
      first.distanceMeters - second.distanceMeters,
  );
}