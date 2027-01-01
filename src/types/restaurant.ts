export type RestaurantOpeningT = {
  days: OpeningDayT[];
  // Fritzy sends null for some friteries
  off_times: OffTimeT[] | null;
  isOnVacation: boolean;
  isTemporarilyClosed: boolean;
};

export type RestaurantT = RestaurantOpeningT & {
  id: string;
  name: { fr: string };
  latitude: number;
  longitude: number;
  address: { city: string };
};

export type RestaurantWithDistanceT = RestaurantT & {
  // In kilometers from the requested position
  distance: number;
};

export interface NearbyFriterie {
  id: string;
  name: string;
  city: string;
  distanceKm: number;
  isOrderableToday: boolean;
}

export type OpeningDayT = {
  // Day of the week, as in Date.getDay(): 0 = Sunday
  id: number;
  hours: OpeningPeriodT[];
};

export type OpeningPeriodT = {
  // Decimal hours: 11.5 = 11:30
  from: number;
  until: number;
};

export type OffTimeT = {
  from: string;
  to: string;
};

export type FriterieStatus =
  | { isOrderableToday: true }
  | { isOrderableToday: false; reopensAt: Date | null };
