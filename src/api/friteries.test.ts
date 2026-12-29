import { getFriteriesNear } from "./friteries";

const USUAL_FRITERIE_ID = "b5ce1d14-b4b4-493c-846b-eaab8a464240";

const oneDegreeNorthOfUsual = { latitude: 51.6375544, longitude: 4.6134811 };

interface TestRestaurant {
  id: string;
  name: string;
  city: string;
  distance?: number;
  latitude?: number;
  isOnVacation: boolean;
}

// Ouverte tous les jours de 11h30 à 13h30, sauf en vacances.
const restaurant = ({ id, name, city, distance, latitude, isOnVacation }: TestRestaurant) => ({
  id,
  name: { fr: name },
  address: { city },
  distance,
  latitude,
  longitude: 4.6134811,
  days: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ id: day, hours: [{ from: 11.5, until: 13.5 }] })),
  off_times: [],
  isOnVacation,
  isTemporarilyClosed: false,
});

const moustache = restaurant({
  id: "moustache-id",
  name: "Chez Moustache",
  city: "Ottignies",
  distance: 3.4,
  isOnVacation: false,
});

const passion = restaurant({ id: "passion-id", name: "Passion Frites", city: "Walhain", distance: 4.1, isOnVacation: true });

const usual = restaurant({
  id: USUAL_FRITERIE_ID,
  name: "Friterie de la gare",
  city: "Mont-Saint-Guibert",
  distance: 0.2,
  latitude: 50.6375544,
  isOnVacation: false,
});

const fritzyAnswers = ({ nearby, restaurantById }: { nearby: unknown[]; restaurantById?: unknown }) => {
  global.fetch = jest.fn().mockImplementation(async (url: string) => ({
    ok: true,
    json: async () => ({ data: url.includes("?") ? nearby : restaurantById }),
  }));
};

describe("getFriteriesNear", () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(2027, 0, 8, 10, 0));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("each friterie near the position has its name, its town, its distance and whether it can take an order today", async () => {
    fritzyAnswers({ nearby: [usual, moustache, passion] });

    const friteries = await getFriteriesNear({ latitude: 50.6375, longitude: 4.6135 });

    expect(friteries).toEqual([
      { id: USUAL_FRITERIE_ID, name: "Friterie de la gare", city: "Mont-Saint-Guibert", distanceKm: 0.2, isOrderableToday: true },
      { id: "moustache-id", name: "Chez Moustache", city: "Ottignies", distanceKm: 3.4, isOrderableToday: true },
      { id: "passion-id", name: "Passion Frites", city: "Walhain", distanceKm: 4.1, isOrderableToday: false },
    ]);
    expect(global.fetch).toHaveBeenCalledWith("https://api.fritzy.be/restaurants?lat=50.6375&lng=4.6135");
  });

  test("the usual friterie is listed even when it is not among the nearest, at the place its distance gives it", async () => {
    const nearer = { ...moustache, distance: 100 };
    const farther = { ...passion, distance: 120 };
    // À un degré de latitude au sud de la position.
    const usualOutOfList = { ...usual, distance: undefined, latitude: 50.6375544 };
    fritzyAnswers({ nearby: [nearer, farther], restaurantById: usualOutOfList });

    const friteries = await getFriteriesNear(oneDegreeNorthOfUsual);

    expect(friteries.map((friterie) => friterie.name)).toEqual(["Chez Moustache", "Friterie de la gare", "Passion Frites"]);
    expect(friteries[1].distanceKm).toBeCloseTo(111.2, 1);
  });

  test("an answer of Fritzy in error is a failure", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 });

    await expect(getFriteriesNear({ latitude: 50.6375, longitude: 4.6135 })).rejects.toThrow("503");
  });
});
