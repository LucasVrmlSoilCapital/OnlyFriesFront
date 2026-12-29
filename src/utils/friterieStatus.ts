import { FriterieStatus, OffTimeT, RestaurantOpeningT } from '../types/restaurant';

const DAYS_SEARCHED_FOR_REOPENING = 31;
const MINUTES_PER_HOUR = 60;

/**
 * Dit si une commande peut encore être passée aujourd'hui, même avant l'ouverture.
 * Les heures de l'API sont lues dans le fuseau du navigateur.
 */
export const getFriterieStatus = (restaurant: RestaurantOpeningT, now: Date): FriterieStatus => {
  const nextPeriodStart = findNextOrderablePeriodStart(restaurant, now);
  const hasPeriodLeftToday = nextPeriodStart !== null && isSameDay(nextPeriodStart, now);
  const isClosedByFriterie = restaurant.isOnVacation || restaurant.isTemporarilyClosed;

  if (hasPeriodLeftToday && !isClosedByFriterie) {
    return { isOrderableToday: true };
  }

  return {
    isOrderableToday: false,
    reopensAt: hasPeriodLeftToday ? null : nextPeriodStart,
  };
};

export const formatFriterieClosedMessage = (reopensAt: Date | null): string => {
  if (reopensAt === null) {
    return "La friterie est fermée pour le moment.";
  }

  return `La friterie est fermée. ${formatReopening(reopensAt)}`;
};

export const formatReopening = (reopensAt: Date): string => {
  const day = reopensAt.toLocaleDateString("fr-BE", { weekday: "long", day: "numeric", month: "long" });
  const minutes = String(reopensAt.getMinutes()).padStart(2, "0");

  return `Elle rouvre ${day} à ${reopensAt.getHours()}h${minutes}.`;
};

const findNextOrderablePeriodStart = (restaurant: RestaurantOpeningT, now: Date): Date | null => {
  for (let daysAhead = 0; daysAhead < DAYS_SEARCHED_FOR_REOPENING; daysAhead++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysAhead);
    const periodStart = findOrderablePeriodStartOn(day, restaurant, now);

    if (periodStart !== null) {
      return periodStart;
    }
  }

  return null;
};

const findOrderablePeriodStartOn = (day: Date, restaurant: RestaurantOpeningT, now: Date): Date | null => {
  const openingDay = restaurant.days.find((openingDay) => openingDay.id === day.getDay());
  const periods = openingDay?.hours ?? [];

  for (const period of periods) {
    const periodStart = atDecimalHour(day, period.from);
    const periodEnd = atDecimalHour(day, period.until);
    const orderableFrom = periodStart > now ? periodStart : now;
    const isOver = periodEnd <= now;

    if (!isOver && !isCoveredByOffTime(orderableFrom, periodEnd, restaurant.off_times ?? [])) {
      return periodStart;
    }
  }

  return null;
};

const atDecimalHour = (day: Date, decimalHour: number): Date => {
  const minutes = Math.round(decimalHour * MINUTES_PER_HOUR);

  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
};

const isCoveredByOffTime = (from: Date, until: Date, offTimes: OffTimeT[]): boolean => {
  return offTimes.some((offTime) => new Date(offTime.from) <= from && new Date(offTime.to) >= until);
};

const isSameDay = (date: Date, otherDate: Date): boolean => {
  return date.toDateString() === otherDate.toDateString();
};
