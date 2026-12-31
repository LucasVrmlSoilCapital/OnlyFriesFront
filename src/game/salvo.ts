import { distanceBetween } from "./geometry";
import { isInSight } from "./sight";
import { Gun, Point } from "./state";

/**
 * Vrai quand un tireur en `position` peut ouvrir une salve vers la cible. Un anneau part sans viser, un éventail de
 * toute distance tant que le tireur est à l'écran du joueur, les autres armes à leur portée.
 */
export const canOpenSalvo = (gun: Gun, position: Point, target: Point): boolean => {
  if (gun.type === "ring") {
    return true;
  }
  if (gun.type === "fan") {
    return isInSight(position, target);
  }

  return distanceBetween(position, target) <= gun.range;
};
