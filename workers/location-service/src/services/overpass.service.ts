import type {
  Coordinates,
  NearbyPlace,
  NearbyPlacesRequest,
  OverpassElement,
  PlaceCategory,
} from "../types/location.types";

import { calculateDistance } from "../utils/distance.util";

const MAX_RESULTS = 30;
const OVERPASS_TIMEOUT_SECONDS = 20;

const OVERPASS_USER_AGENT =
  "Lokestays/1.0 (https://lokestays.com; location discovery)";

class OverpassServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OverpassServiceError";
  }
}

interface ParsedPlace {
  id: string;
  name: string;
  category: PlaceCategory;
  latitude: number;
  longitude: number;
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isValidCoordinate(
  latitude: number,
  longitude: number,
): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/**
 * Validates external Overpass API data.
 *
 * Time complexity: O(n + t), where n is the number
 * of elements and t is the total number of tags.
 *
 * Space complexity: O(n).
 */
function parseOverpassResponse(
  value: unknown,
): OverpassElement[] {
  if (!isRecord(value) || !Array.isArray(value.elements)) {
    throw new OverpassServiceError(
      "Invalid response received from OpenStreetMap.",
    );
  }

  const elements: OverpassElement[] = [];

  for (const item of value.elements) {
    if (!isRecord(item)) {
      throw new OverpassServiceError(
        "Invalid Overpass element.",
      );
    }

    const { type, id, lat, lon, center, tags } = item;

    if (
      (type !== "node" &&
        type !== "way" &&
        type !== "relation") ||
      typeof id !== "number" ||
      !Number.isSafeInteger(id) ||
      id <= 0
    ) {
      throw new OverpassServiceError(
        "Invalid Overpass element metadata.",
      );
    }

    let validatedTags: Record<string, string> | undefined;

    if (tags !== undefined) {
      if (
        !isRecord(tags) ||
        !Object.values(tags).every(
          (tag) => typeof tag === "string",
        )
      ) {
        throw new OverpassServiceError(
          "Invalid Overpass element tags.",
        );
      }

      validatedTags = {};

      for (const [key, tag] of Object.entries(tags)) {
        if (typeof tag !== "string") {
          throw new OverpassServiceError(
            "Invalid Overpass element tag.",
          );
        }

        validatedTags[key] = tag;
      }
    }

    let validatedCenter:
      | { lat: number; lon: number }
      | undefined;

    if (center !== undefined) {
      if (
        !isRecord(center) ||
        typeof center.lat !== "number" ||
        typeof center.lon !== "number" ||
        !isValidCoordinate(center.lat, center.lon)
      ) {
        throw new OverpassServiceError(
          "Invalid Overpass element center.",
        );
      }

      validatedCenter = {
        lat: center.lat,
        lon: center.lon,
      };
    }

    if (type === "node") {
      if (
        typeof lat !== "number" ||
        typeof lon !== "number" ||
        !isValidCoordinate(lat, lon)
      ) {
        throw new OverpassServiceError(
          "Invalid Overpass node coordinates.",
        );
      }

      elements.push({
        type,
        id,
        lat,
        lon,
        ...(validatedTags === undefined
          ? {}
          : { tags: validatedTags }),
      });

      continue;
    }

    elements.push({
      type,
      id,
      ...(validatedCenter === undefined
        ? {}
        : { center: validatedCenter }),
      ...(validatedTags === undefined
        ? {}
        : { tags: validatedTags }),
    });
  }

  return elements;
}

/**
 * Maps OpenStreetMap tags to Lokestays categories.
 */
function classifyPlace(
  tags: Record<string, string>,
): PlaceCategory | null {
  const tourism = tags.tourism;
  const historic = tags.historic;
  const natural = tags.natural;
  const leisure = tags.leisure;
  const shop = tags.shop;
  const amenity = tags.amenity;
  const railway = tags.railway;
  const aeroway = tags.aeroway;
  const waterway = tags.waterway;

  if (
    ["museum", "attraction", "viewpoint"].includes(
      tourism ?? "",
    ) ||
    [
      "monument",
      "castle",
      "archaeological_site",
      "memorial",
    ].includes(historic ?? "")
  ) {
    return "attraction";
  }

  if (
    leisure === "park" ||
    ["water", "peak", "wood"].includes(natural ?? "") ||
    waterway === "waterfall"
  ) {
    return "nature";
  }

  if (
    ["mall", "department_store"].includes(shop ?? "") ||
    amenity === "marketplace"
  ) {
    return "shopping";
  }

  if (
    ["restaurant", "cafe", "fast_food"].includes(
      amenity ?? "",
    )
  ) {
    return "restaurant";
  }

  if (
    aeroway === "aerodrome" ||
    amenity === "bus_station" ||
    railway === "station"
  ) {
    return "transportation";
  }

  return null;
}

function getElementCoordinates(
  element: OverpassElement,
): Coordinates | null {
  if (element.type === "node") {
    if (
      element.lat === undefined ||
      element.lon === undefined
    ) {
      return null;
    }

    return {
      latitude: element.lat,
      longitude: element.lon,
    };
  }

  if (element.center === undefined) {
    return null;
  }

  return {
    latitude: element.center.lat,
    longitude: element.center.lon,
  };
}

function normalizePlace(
  element: OverpassElement,
): ParsedPlace | null {
  const tags = element.tags;

  if (
    tags === undefined ||
    tags.name === undefined ||
    tags.name.trim().length === 0
  ) {
    return null;
  }

  const category = classifyPlace(tags);
  const coordinates = getElementCoordinates(element);

  if (category === null || coordinates === null) {
    return null;
  }

  return {
    id: `${element.type}/${element.id}`,
    name: tags.name.trim(),
    category,
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
  };
}

function buildOverpassQuery(
  request: NearbyPlacesRequest,
): string {
  const { latitude, longitude, radiusMeters } = request;

  const around =
    `around:${radiusMeters},${latitude},${longitude}`;

  return `
    [out:json][timeout:${OVERPASS_TIMEOUT_SECONDS}];
    (
      nwr(${around})[name][tourism];
      nwr(${around})[name][historic];
      nwr(${around})[name][leisure=park];
      nwr(${around})[name][natural];
      nwr(${around})[name][shop];
      nwr(${around})[name][amenity~"^(restaurant|cafe|fast_food|marketplace|bus_station)$"];
      nwr(${around})[name][aeroway=aerodrome];
      nwr(${around})[name][railway=station];
      nwr(${around})[name][waterway=waterfall];
    );
    out center tags;
  `;
}

/**
 * Restricts the service to the configured official Overpass endpoint.
 */
const ALLOWED_OVERPASS_HOSTS = new Set([
  "overpass-api.de",
  "ethiopia.overpass.openplaceguide.org",
]);

function validateOverpassUrl(value: string): URL {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new OverpassServiceError("Invalid Overpass service URL.");
  }

  if (
    url.protocol !== "https:" ||
    !ALLOWED_OVERPASS_HOSTS.has(url.hostname) ||
    url.pathname !== "/api/interpreter" ||
    url.username !== "" ||
    url.password !== ""
  ) {
    throw new OverpassServiceError("Overpass service URL is not allowed.");
  }

  return url;
}

/**
 * Sends a validated query to Overpass and normalizes the results.
 *
 * Deduplication: O(n) average.
 * Distance calculations: O(n).
 * Sorting: O(n log n).
 * Space complexity: O(n).
 */
export async function discoverNearbyPlaces(
  request: NearbyPlacesRequest,
  overpassUrl: string,
  signal: AbortSignal,
): Promise<NearbyPlace[]> {
  const url = validateOverpassUrl(overpassUrl);
  const query = buildOverpassQuery(request);

  let response: Response;

  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
        "User-Agent": OVERPASS_USER_AGENT,
      },
      body: new URLSearchParams({
        data: query,
      }),
      signal,
    });
  } catch (error: unknown) {
    if (signal.aborted) {
      throw new OverpassServiceError(
        "OpenStreetMap request timed out or was aborted.",
      );
    }

    throw new OverpassServiceError(
      "Unable to reach the OpenStreetMap service.",
    );
  }

  if (!response.ok) {
    throw new OverpassServiceError(
      `OpenStreetMap returned HTTP ${response.status}.`,
    );
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new OverpassServiceError(
      "OpenStreetMap returned invalid JSON.",
    );
  }

  const elements = parseOverpassResponse(payload);

  const uniquePlaces = new Map<string, NearbyPlace>();

  const origin: Coordinates = {
    latitude: request.latitude,
    longitude: request.longitude,
  };

  for (const element of elements) {
    const place = normalizePlace(element);

    if (
      place === null ||
      uniquePlaces.has(place.id)
    ) {
      continue;
    }

    const distanceMeters = calculateDistance(
      origin,
      {
        latitude: place.latitude,
        longitude: place.longitude,
      },
    );

    if (distanceMeters > request.radiusMeters) {
      continue;
    }

    uniquePlaces.set(place.id, {
      ...place,
      distanceMeters: Math.round(distanceMeters),
    });
  }

  return [...uniquePlaces.values()]
    .sort(
      (firstPlace, secondPlace) =>
        firstPlace.distanceMeters -
        secondPlace.distanceMeters,
    )
    .slice(0, MAX_RESULTS);
}