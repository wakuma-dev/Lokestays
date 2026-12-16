import type { Coordinates } from "../types/location.types";
const EARTH_RADIUS_METERS = 6_371_000;
export function calculateDistance(
  origin: Coordinates,
  destination: Coordinates,
): number {
  const toRadians = (degrees: number): number =>
    (degrees * Math.PI) / 180;
  const latitudeDifference = toRadians(
    destination.latitude - origin.latitude,
  );
  const longitudeDifference = toRadians(
    destination.longitude - origin.longitude,
  );
  const originLatitude = toRadians(origin.latitude);
  const destinationLatitude = toRadians(destination.latitude);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(originLatitude) *
      Math.cos(destinationLatitude) *
      Math.sin(longitudeDifference / 2) ** 2;
  const centralAngle =
    2 * Math.atan2(
      Math.sqrt(haversine),
      Math.sqrt(1 - haversine),
    );
  return EARTH_RADIUS_METERS * centralAngle;
}