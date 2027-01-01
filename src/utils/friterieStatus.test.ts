import { i18n } from '../i18n';
import { RestaurantOpeningT } from '../types/restaurant';
import { formatFriterieClosedMessage, getFriterieStatus } from './friterieStatus';

const TUESDAY = 2;
const WEDNESDAY = 3;
const LUNCH = { from: 11.5, until: 13.5 };
const EVENING = { from: 18, until: 20.75 };

// 5 January 2027 is a Tuesday.
const tuesdayAt = (hours: number, minutes: number) => new Date(2027, 0, 5, hours, minutes);
const wednesdayAt = (hours: number, minutes: number) => new Date(2027, 0, 6, hours, minutes);

const openTuesdayAndWednesday = (): RestaurantOpeningT => ({
  days: [
    { id: TUESDAY, hours: [LUNCH, EVENING] },
    { id: WEDNESDAY, hours: [LUNCH] },
  ],
  off_times: [],
  isOnVacation: false,
  isTemporarilyClosed: false,
});

describe("getFriterieStatus", () => {
  test("an order is possible before the friterie opens today", () => {
    const restaurant = openTuesdayAndWednesday();

    const status = getFriterieStatus(restaurant, tuesdayAt(10, 0));

    expect(status).toEqual({ isOrderableToday: true });
  });

  test("a friterie for which Fritzy gives no list of off times is open on its opening hours", () => {
    const restaurant = { ...openTuesdayAndWednesday(), off_times: null };

    const status = getFriterieStatus(restaurant, tuesdayAt(10, 0));

    expect(status).toEqual({ isOrderableToday: true });
  });

  test("an order is possible between two opening periods of today", () => {
    const restaurant = openTuesdayAndWednesday();

    const status = getFriterieStatus(restaurant, tuesdayAt(15, 0));

    expect(status).toEqual({ isOrderableToday: true });
  });

  test("the friterie is closed after today's last opening period, until tomorrow's first", () => {
    const restaurant = openTuesdayAndWednesday();

    const status = getFriterieStatus(restaurant, tuesdayAt(21, 0));

    expect(status).toEqual({ isOrderableToday: false, reopensAt: wednesdayAt(11, 30) });
  });

  test("the friterie is closed on a weekday without opening hours", () => {
    const restaurant = openTuesdayAndWednesday();
    const mondayMorning = new Date(2027, 0, 4, 10, 0);

    const status = getFriterieStatus(restaurant, mondayMorning);

    expect(status).toEqual({ isOrderableToday: false, reopensAt: tuesdayAt(11, 30) });
  });

  test("the friterie is closed when an off time covers the rest of today", () => {
    const restaurant = openTuesdayAndWednesday();
    restaurant.off_times = [
      { from: tuesdayAt(0, 0).toISOString(), to: tuesdayAt(23, 59).toISOString() },
    ];

    const status = getFriterieStatus(restaurant, tuesdayAt(10, 0));

    expect(status).toEqual({ isOrderableToday: false, reopensAt: wednesdayAt(11, 30) });
  });

  test("an order is possible when an off time covers only part of an opening period", () => {
    const restaurant = openTuesdayAndWednesday();
    restaurant.days = [{ id: TUESDAY, hours: [LUNCH] }];
    restaurant.off_times = [
      { from: tuesdayAt(11, 30).toISOString(), to: tuesdayAt(12, 0).toISOString() },
    ];

    const status = getFriterieStatus(restaurant, tuesdayAt(10, 0));

    expect(status).toEqual({ isOrderableToday: true });
  });

  test("the friterie is closed when Fritzy says it is on vacation", () => {
    const restaurant = openTuesdayAndWednesday();
    restaurant.isOnVacation = true;
    restaurant.off_times = [
      { from: tuesdayAt(0, 0).toISOString(), to: tuesdayAt(23, 59).toISOString() },
    ];

    const status = getFriterieStatus(restaurant, tuesdayAt(10, 0));

    expect(status).toEqual({ isOrderableToday: false, reopensAt: wednesdayAt(11, 30) });
  });

  test("the reopening is unknown when the friterie is temporarily closed during today's hours", () => {
    const restaurant = openTuesdayAndWednesday();
    restaurant.isTemporarilyClosed = true;

    const status = getFriterieStatus(restaurant, tuesdayAt(10, 0));

    expect(status).toEqual({ isOrderableToday: false, reopensAt: null });
  });

  test("the reopening is unknown when no opening period exists", () => {
    const restaurant = openTuesdayAndWednesday();
    restaurant.days = [];

    const status = getFriterieStatus(restaurant, tuesdayAt(10, 0));

    expect(status).toEqual({ isOrderableToday: false, reopensAt: null });
  });
});

describe("formatFriterieClosedMessage", () => {
  test("the message gives the day and time of the reopening", () => {
    const message = formatFriterieClosedMessage(wednesdayAt(11, 30));

    expect(message).toBe("The friterie is closed. It reopens on Wednesday, 6 January at 11:30.");
  });

  test("the message gives no date when the reopening is unknown", () => {
    const message = formatFriterieClosedMessage(null);

    expect(message).toBe("The friterie is closed for now.");
  });

  test("in French, the day and the time of the reopening are written the French way", () => {
    i18n.changeLanguage("fr");

    const message = formatFriterieClosedMessage(wednesdayAt(11, 30));

    expect(message).toBe("La friterie est fermée. Elle rouvre mercredi 6 janvier à 11h30.");
  });
});
