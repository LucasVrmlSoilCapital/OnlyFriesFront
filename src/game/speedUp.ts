import { ENEMIES } from "./config";
import { distanceBetween } from "./geometry";
import { Enemy, SpeedUpPower } from "./state";

/**
 * The power of a garlic close enough to speed up this vegetable, `null` with no such garlic. Several garlics do not add
 * up.
 */
export const speedUpReceivedBy = (enemy: Enemy, enemies: Enemy[]): SpeedUpPower | null => {
  const { isBoss, power } = ENEMIES[enemy.kind];
  if (isBoss || power?.type === "speedUp") {
    return null;
  }

  for (const other of enemies) {
    const speedUp = speedUpReaching(other, enemy);
    if (speedUp !== null) {
      return speedUp;
    }
  }

  return null;
};

/** The speed-up power of `other` when `enemy` is within its reach. */
const speedUpReaching = (other: Enemy, enemy: Enemy): SpeedUpPower | null => {
  const { power } = ENEMIES[other.kind];
  if (power?.type !== "speedUp") {
    return null;
  }

  return distanceBetween(other.position, enemy.position) <= power.reach ? power : null;
};
