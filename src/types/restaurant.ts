export type RestaurantOpeningT = {
  days: OpeningDayT[];
  // Fritzy envoie null pour certaines friteries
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
  // En kilomètres depuis la position demandée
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
  // Jour de la semaine, comme Date.getDay() : 0 = dimanche
  id: number;
  hours: OpeningPeriodT[];
};

export type OpeningPeriodT = {
  // Heures décimales : 11.5 = 11h30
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
