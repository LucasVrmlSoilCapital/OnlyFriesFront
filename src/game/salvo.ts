import { distanceBetween } from "./geometry";
import { isInSight } from "./sight";
import { Gun, Point } from "./state";

/**
 * Vrai quand un tireur en `position` peut ouvrir une salve vers la cible. Un anneau part sans viser et les spores se
 * sèment de toute distance. Un éventail part de toute distance tant que le tireur est à l'écran du joueur, les autres
 * armes à leur portée.
 */
export const canOpenSalvo = (gun: Gun, position: Point, target: Point): boolean => {
  if (gun.type === "ring" || gun.type === "spores") {
    return true;
  }
  if (gun.type === "fan") {
    return isInSight(position, target);
  }

  return distanceBetween(position, target) <= gun.range;
};
