import { FORMAT_LOCALES, getLanguage, i18n } from '../i18n';
import { FriterieStatus, OffTimeT, RestaurantOpeningT } from '../types/restaurant';

const DAYS_SEARCHED_FOR_REOPENING = 31;
const MINUTES_PER_HOUR = 60;

/**
 * Says whether an order can still be placed today, even before the opening.
 * The hours of the API are read in the browser's time zone.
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
    return i18n.t("start.closed.forNow");
  }

  return i18n.t("start.closed.reopening", getReopeningDayAndTime(reopensAt));
};

/** Only the day is written in the chosen language. */
export const getReopeningDayAndTime = (reopensAt: Date): { day: string; hours: number; minutes: string } => ({
  day: reopensAt.toLocaleDateString(FORMAT_LOCALES[getLanguage()], { weekday: "long", day: "numeric", month: "long" }),
  hours: reopensAt.getHours(),
  minutes: String(reopensAt.getMinutes()).padStart(2, "0"),
});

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
