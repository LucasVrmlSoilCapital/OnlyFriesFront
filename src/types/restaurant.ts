export type RestaurantOpeningT = {
  days: OpeningDayT[];
  off_times: OffTimeT[];
  isOnVacation: boolean;
  isTemporarilyClosed: boolean;
};

export type RestaurantT = RestaurantOpeningT & {
  id: string;
  name: { fr: string };
};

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
