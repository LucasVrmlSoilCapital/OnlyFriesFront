import { TICKS_PER_SECOND } from "../../game";

const TICK_MS = 1000 / TICKS_PER_SECOND;
// After a freeze, the game does not catch up more than this time.
const LONGEST_FRAME_MS = 250;
// Absorbs the rounding of the added milliseconds.
const ROUNDING_MARGIN = 1e-6;

export interface Clock {
  /** The number of ticks to play for the frame shown at time `now`, in milliseconds. */
  ticksAt: (now: number) => number;
  pause: () => void;
}

export const createClock = (): Clock => {
  let previousFrameAt: number | null = null;
  let pendingMs = 0;

  return {
    ticksAt: (now) => {
      const elapsedMs = previousFrameAt === null ? 0 : Math.min(now - previousFrameAt, LONGEST_FRAME_MS);
      previousFrameAt = now;
      pendingMs += elapsedMs;

      const ticks = Math.floor(pendingMs / TICK_MS + ROUNDING_MARGIN);
      pendingMs -= ticks * TICK_MS;

      return ticks;
    },
    pause: () => {
      previousFrameAt = null;
    },
  };
};
