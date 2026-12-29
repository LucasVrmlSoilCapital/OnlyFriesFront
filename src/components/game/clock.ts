import { TICKS_PER_SECOND } from "../../game";

const TICK_MS = 1000 / TICKS_PER_SECOND;
// Après un blocage, le jeu ne rattrape pas plus que ce temps.
const LONGEST_FRAME_MS = 250;
// Absorbe l'arrondi des millisecondes additionnées.
const ROUNDING_MARGIN = 1e-6;

export interface Clock {
  /** Le nombre de ticks à jouer pour l'image affichée à l'instant `now`, en millisecondes. */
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
