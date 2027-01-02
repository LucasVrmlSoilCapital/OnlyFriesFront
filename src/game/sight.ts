import { MAP, SIGHT } from "./config";
import { Point } from "./state";

/** The point of the map at the centre of the screen: the mascot, except near the edges. */
export const sightCenter = ({ x, y }: Point): Point => ({
  x: keepFromEdges(x, MAP.width),
  y: keepFromEdges(y, MAP.height),
});

/**
 * True when this point of the map, or the character standing there, can be seen on the player's screen. The screen
 * shows the map at a slant: its width follows `x - y`, its height `x + y`.
 */
export const isInSight = (point: Point, player: Point): boolean => {
  const center = sightCenter(player);
  const offsetAcross = point.x - center.x - (point.y - center.y);
  const offsetDown = point.x - center.x + (point.y - center.y);

  return Math.abs(offsetAcross) <= SIGHT.reachAcross && offsetDown >= -SIGHT.reachUp && offsetDown <= SIGHT.reachDown;
};

const keepFromEdges = (coordinate: number, side: number): number =>
  Math.min(Math.max(coordinate, SIGHT.edgeMargin), side - SIGHT.edgeMargin);
