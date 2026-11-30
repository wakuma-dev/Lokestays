import type { Coordinates } from "@/feature/location/types/location.types";
const EARTH_RADIUS_METERS = 6_371_000;
export function calculateDistance(
  origin: Coordinates,
  destination: Coordinates,
): number {
  const toRadians = (degrees: number): number =>
    (degrees * Math.PI) / 180;

  const latitude1 = toRadians(origin.latitude);
  const latitude2 = toRadians(destination.latitude);
  const latitudeDifference = latitude2 - latitude1;
  const longitudeDifference = toRadians(
    destination.longitude - origin.longitude,
  );

  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(latitude1) *
      Math.cos(latitude2) *
      Math.sin(longitudeDifference / 2) ** 2;

  const centralAngle =
    2 *
    Math.atan2(
      Math.sqrt(haversine),
      Math.sqrt(1 - haversine),
    );

  return EARTH_RADIUS_METERS * centralAngle;
}