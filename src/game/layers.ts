import { ENEMIES } from "./config";
import { Enemy } from "./state";

/** Les couches qu'un légume a perdues, zéro pour un légume qui n'en a pas. */
export const lostLayersOf = ({ kind, health, maxHealth }: Enemy): number => {
  const { power } = ENEMIES[kind];
  if (power?.type !== "layers") {
    return 0;
  }

  return power.count - Math.ceil((health * power.count) / maxHealth);
};
