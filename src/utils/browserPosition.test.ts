import { getBrowserPosition } from "./browserPosition";

const givenGeolocation = (getCurrentPosition: Geolocation["getCurrentPosition"]) => {
  Object.defineProperty(navigator, "geolocation", { value: { getCurrentPosition }, configurable: true });
};

describe("getBrowserPosition", () => {
  afterEach(() => {
    jest.useRealTimers();
    Reflect.deleteProperty(navigator, "geolocation");
  });

  test("the position the browser gives is returned", async () => {
    givenGeolocation((onPosition) =>
      onPosition({ coords: { latitude: 50.6, longitude: 4.6 } } as GeolocationPosition)
    );

    await expect(getBrowserPosition()).resolves.toEqual({ latitude: 50.6, longitude: 4.6 });
  });

  test("there is no position when the person refuses it", async () => {
    givenGeolocation((onPosition, onError) => onError?.({ code: 1 } as GeolocationPositionError));

    await expect(getBrowserPosition()).resolves.toBeNull();
  });

  test("there is no position in a browser without geolocation", async () => {
    await expect(getBrowserPosition()).resolves.toBeNull();
  });

  test("there is no position when the browser has not answered after ten seconds", async () => {
    jest.useFakeTimers();
    givenGeolocation(() => {});

    const position = getBrowserPosition();
    jest.advanceTimersByTime(10_000);

    await expect(position).resolves.toBeNull();
  });
});
