const DISTANCE_FORMAT = new Intl.NumberFormat("fr-BE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const formatDistance = (distanceKm: number): string => `${DISTANCE_FORMAT.format(distanceKm)} km`;
