import { Position } from "../types/position";

// A person who closes the permission request without answering triggers no answer from the browser.
const POSITION_WAIT_MS = 10_000;

/** Asks the browser for the position. `null` when it is refused, unavailable or too slow to come. */
export const getBrowserPosition = (): Promise<Position | null> =>
  new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    setTimeout(() => resolve(null), POSITION_WAIT_MS);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      () => resolve(null)
    );
  });
