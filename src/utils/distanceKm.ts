import { Position } from "../types/position";

const EARTH_RADIUS_KM = 6371;

/** The distance as the crow flies, by the haversine formula. */
export const distanceKm = (origin: Position, destination: Position): number => {
  const latitudeGap = toRadians(destination.latitude - origin.latitude);
  const longitudeGap = toRadians(destination.longitude - origin.longitude);
  const cosines = Math.cos(toRadians(origin.latitude)) * Math.cos(toRadians(destination.latitude));
  const haversine = Math.sin(latitudeGap / 2) ** 2 + cosines * Math.sin(longitudeGap / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(haversine));
};

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;
