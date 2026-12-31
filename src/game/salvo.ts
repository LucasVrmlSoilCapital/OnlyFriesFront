import { distanceBetween } from "./geometry";
import { Gun, Point } from "./state";

/**
 * Vrai quand un tireur en `position` peut ouvrir une salve vers la cible. Un anneau part sans viser, les autres armes à
 * leur portée.
 */
export const canOpenSalvo = (gun: Gun, position: Point, target: Point): boolean => {
  if (gun.type === "ring") {
    return true;
  }

  return distanceBetween(position, target) <= gun.range;
};
