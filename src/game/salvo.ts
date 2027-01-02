import { distanceBetween } from "./geometry";
import { isInSight } from "./sight";
import { Gun, Point } from "./state";

/**
 * True when a shooter at `position` can open a salvo toward the target. A ring goes off without aiming and spores are
 * sown from any distance. A fan is thrown from any distance while the shooter is on the player's screen, the other
 * weapons within their range.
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
