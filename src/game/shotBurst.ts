import { AMMUNITION } from "./config";
import { distanceBetween, vectorTowards } from "./geometry";
import { AmmunitionKind, BurstShape, EnemyShot, Point } from "./state";

// Des directions données par leurs coordonnées, sans angle : sinus et cosinus peuvent varier d'un moteur à l'autre.
export const RING_AIMS: Point[] = [
  { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }, { x: -1, y: 1 },
  { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 },
];

// Les directions dans le repère du projectile, `x` le long de son vol et `y` en travers. Les morceaux de la croix
// partent à 45 degrés de ce vol.
const BURST_AIMS: Record<BurstShape, Point[]> = {
  cross: [{ x: 1, y: 1 }, { x: -1, y: 1 }, { x: -1, y: -1 }, { x: 1, y: -1 }],
  ring: RING_AIMS,
};

interface Burst {
  position: Point;
  pieces: Omit<EnemyShot, "id">[];
}

/** Les ticks de vol avant qu'un projectile tiré de `from` éclate en `target`, `undefined` s'il n'éclate pas. */
export const ticksBeforeBurstOf = (kind: AmmunitionKind, from: Point, target: Point): number | undefined => {
  const { speed, burst } = AMMUNITION[kind];
  if (burst === undefined) {
    return undefined;
  }

  // Au moins un tick : un projectile tiré sur place doit quand même finir son vol.
  return Math.max(1, Math.round(distanceBetween(from, target) / speed));
};

/** L'éclatement d'un projectile qui finit son vol : aucun avant, ou s'il n'éclate pas. */
export const burstsOf = ({ kind, position, velocity, ticksLeft }: EnemyShot): Burst[] => {
  const { burst } = AMMUNITION[kind];
  if (burst === undefined || ticksLeft !== 0) {
    return [];
  }

  const aims = BURST_AIMS[burst.shape].map((aim) => turnedTowards(velocity, aim));

  return [{ position, pieces: burstShotsFrom(burst.into, position, aims) }];
};

/** Les projectiles d'une sorte qui partent de `position`, un dans chacune des directions `aims`. */
export const burstShotsFrom = (kind: AmmunitionKind, position: Point, aims: Point[]): Omit<EnemyShot, "id">[] => {
  const { speed, reachTicks } = AMMUNITION[kind];

  return aims.map((aim) => ({ kind, position, velocity: vectorTowards({ x: 0, y: 0 }, aim, speed), ticksLeft: reachTicks }));
};

// Sans angle : sinus et cosinus peuvent varier d'un moteur à l'autre.
const turnedTowards = (heading: Point, { x, y }: Point): Point => ({
  x: heading.x * x - heading.y * y,
  y: heading.y * x + heading.x * y,
});
