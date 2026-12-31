import { AMMUNITION } from "./config";
import { vectorTowards } from "./geometry";
import { AmmunitionKind, EnemyShot, Point } from "./state";

/** Les projectiles d'une sorte qui partent de `position`, un dans chacune des directions `aims`. */
export const burstShotsFrom = (kind: AmmunitionKind, position: Point, aims: Point[]): Omit<EnemyShot, "id">[] => {
  const { speed, reachTicks } = AMMUNITION[kind];

  return aims.map((aim) => ({ kind, position, velocity: vectorTowards({ x: 0, y: 0 }, aim, speed), ticksLeft: reachTicks }));
};
