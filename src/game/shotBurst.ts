import { AMMUNITION, EIGHT_DIRECTIONS } from "./config";
import { distanceBetween, turnedTowards, vectorTowards } from "./geometry";
import { AmmunitionKind, BurstShape, EnemyShot, Point } from "./state";

// The directions in the frame of the projectile, `x` along its flight and `y` across. The pieces of the cross go off at
// 45 degrees from that flight.
const BURST_AIMS: Record<BurstShape, Point[]> = {
  cross: [{ x: 1, y: 1 }, { x: -1, y: 1 }, { x: -1, y: -1 }, { x: 1, y: -1 }],
  ring: EIGHT_DIRECTIONS,
};

interface Burst {
  position: Point;
  pieces: Omit<EnemyShot, "id">[];
}

/** The ticks of flight before a projectile shot from `from` bursts at `target`, `undefined` if it does not burst. */
export const ticksBeforeBurstOf = (kind: AmmunitionKind, from: Point, target: Point): number | undefined => {
  const { speed, burst } = AMMUNITION[kind];
  if (burst === undefined) {
    return undefined;
  }

  // At least one tick: a projectile shot on the spot must still finish its flight.
  return Math.max(1, Math.round(distanceBetween(from, target) / speed));
};

/** The burst of a projectile that ends its flight: none before that, or if it does not burst. */
export const burstsOf = ({ kind, position, velocity, ticksLeft }: EnemyShot): Burst[] => {
  const { burst } = AMMUNITION[kind];
  if (burst === undefined || ticksLeft !== 0) {
    return [];
  }

  const aims = BURST_AIMS[burst.shape].map((aim) => turnedTowards(velocity, aim));

  return [{ position, pieces: burstShotsFrom(burst.into, position, aims) }];
};

/** The projectiles of one kind that leave `position`, one in each of the `aims` directions. */
export const burstShotsFrom = (kind: AmmunitionKind, position: Point, aims: Point[]): Omit<EnemyShot, "id">[] => {
  const { speed, reachTicks } = AMMUNITION[kind];

  return aims.map((aim) => ({ kind, position, velocity: vectorTowards({ x: 0, y: 0 }, aim, speed), ticksLeft: reachTicks }));
};
