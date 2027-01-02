import { EIGHT_DIRECTIONS, ENEMIES, PATH_CUTTING, SURROUND } from "./config";
import { addPoints, Circle, distanceBetween, keepInsideMap, touchesProp, vectorTowards } from "./geometry";
import { isPathCutter } from "./pathCutting";
import { Enemy, GameState, Point } from "./state";

/** Where an enemy walks to in order to go around the mascot, `null` for an enemy that walks as usual. */
export const nextPlaceOnWayRound = (enemy: Enemy, state: GameState): Point | null => {
  if (!canGoRound(enemy, state)) {
    return null;
  }

  const places = placesAround(state.player.position);
  const ways = waysToSide(places, enemy);
  const { radius } = ENEMIES[enemy.kind];
  // Toward a position off the map or taken by a prop, the vegetable would get stuck.
  const openWay = ways.find((way) => isOpenWay(way, radius));

  // When the enemy is already on its side, the way is empty.
  return openWay?.[0] ?? null;
};

const canGoRound = (enemy: Enemy, { waveNumber, player }: GameState): boolean => {
  const takesSide = SURROUND.kinds.includes(enemy.kind) && !isPathCutter(enemy);
  const isFarFromPlayer = distanceBetween(enemy.position, player.position) > SURROUND.straightWalkRange;

  return waveNumber >= SURROUND.firstWave && takesSide && isFarFromPlayer;
};

const placesAround = (player: Point): Point[] =>
  EIGHT_DIRECTIONS.map((direction) => addPoints(player, vectorTowards({ x: 0, y: 0 }, direction, SURROUND.ringRadius)));

// The two ways to the enemy's side, the shorter one first. A way is a sequence of neighbouring positions, without the
// one where the enemy is.
const waysToSide = (places: Point[], enemy: Enemy): Point[][] => {
  const currentPlaceIndex = nearestPlaceIndex(places, enemy.position);
  const sideIndex = sideOf(enemy);
  const stepsToSide = (sideIndex - currentPlaceIndex + places.length) % places.length;
  const shortestTurnDirection = stepsToSide <= places.length / 2 ? 1 : -1;

  return [shortestTurnDirection, -shortestTurnDirection].map((turnDirection) => wayAlong(places, { currentPlaceIndex, sideIndex, turnDirection }));
};

const isOpenWay = (way: Point[], radius: number): boolean => way.every((place) => isOpen({ position: place, radius }));

const isOpen = (circle: Circle): boolean => {
  const { x, y } = keepInsideMap(circle.position, circle.radius);
  const isOnMap = x === circle.position.x && y === circle.position.y;

  return isOnMap && !touchesProp(circle);
};

const nearestPlaceIndex = (places: Point[], position: Point): number => {
  const distances = places.map((place) => distanceBetween(position, place));

  return distances.indexOf(Math.min(...distances));
};

// The runners that take a side all have an odd number: without the division, they would only get four of the eight
// sides.
const sideOf = ({ id }: Enemy): number => Math.floor(id / PATH_CUTTING.oneRunnerIn) % EIGHT_DIRECTIONS.length;

const wayAlong = (places: Point[], { currentPlaceIndex, sideIndex, turnDirection }: { currentPlaceIndex: number; sideIndex: number; turnDirection: number }): Point[] => {
  const way: Point[] = [];
  let index = currentPlaceIndex;

  while (index !== sideIndex) {
    index = (index + turnDirection + places.length) % places.length;
    way.push(places[index]);
  }

  return way;
};
