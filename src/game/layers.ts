import { ENEMIES } from "./config";
import { Enemy } from "./state";

/** The layers a vegetable has lost, zero for a vegetable that has none. */
export const lostLayersOf = ({ kind, health, maxHealth }: Enemy): number => {
  const { power } = ENEMIES[kind];
  if (power?.type !== "layers") {
    return 0;
  }

  return power.count - Math.ceil((health * power.count) / maxHealth);
};
