import { ENEMIES } from "./config";
import { distanceBetween } from "./geometry";
import { Enemy, SpeedUpPower } from "./state";

/** Le pouvoir d'un ail assez proche pour accélérer ce légume, `null` sans un tel ail. Plusieurs ails ne s'ajoutent pas. */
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

/** Le pouvoir d'accélération de `other` quand `enemy` est à sa portée. */
const speedUpReaching = (other: Enemy, enemy: Enemy): SpeedUpPower | null => {
  const { power } = ENEMIES[other.kind];
  if (power?.type !== "speedUp") {
    return null;
  }

  return distanceBetween(other.position, enemy.position) <= power.reach ? power : null;
};
