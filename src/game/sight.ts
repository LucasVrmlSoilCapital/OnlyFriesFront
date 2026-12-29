import { MAP, SIGHT } from "./config";
import { Point } from "./state";

/** Le point de la carte au centre de l'écran : la mascotte, sauf près des bords. */
export const sightCenter = ({ x, y }: Point): Point => ({
  x: keepFromEdges(x, MAP.width),
  y: keepFromEdges(y, MAP.height),
});

/**
 * Vrai quand ce point de la carte, ou le personnage qui s'y tient, peut se voir à l'écran du joueur. L'écran
 * montre la carte de biais : sa largeur suit `x - y`, sa hauteur `x + y`.
 */
export const isInSight = (point: Point, player: Point): boolean => {
  const center = sightCenter(player);
  const offsetAcross = point.x - center.x - (point.y - center.y);
  const offsetDown = point.x - center.x + (point.y - center.y);

  return Math.abs(offsetAcross) <= SIGHT.reachAcross && offsetDown >= -SIGHT.reachUp && offsetDown <= SIGHT.reachDown;
};

const keepFromEdges = (coordinate: number, side: number): number =>
  Math.min(Math.max(coordinate, SIGHT.edgeMargin), side - SIGHT.edgeMargin);
