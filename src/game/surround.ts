import { EIGHT_DIRECTIONS, ENEMIES, PATH_CUTTING, SURROUND } from "./config";
import { addPoints, Circle, distanceBetween, keepInsideMap, touchesProp, vectorTowards } from "./geometry";
import { isPathCutter } from "./pathCutting";
import { Enemy, GameState, Point } from "./state";

/** La place où un ennemi marche pour contourner la mascotte, `null` pour un ennemi qui marche comme d'habitude. */
export const nextPlaceOnWayRound = (enemy: Enemy, state: GameState): Point | null => {
  if (!canGoRound(enemy, state)) {
    return null;
  }

  const places = placesAround(state.player.position);
  const ways = waysToSide(places, enemy);
  const { radius } = ENEMIES[enemy.kind];
  // Vers une place hors de la carte ou prise par un décor, le légume resterait coincé.
  const openWay = ways.find((way) => isOpenWay(way, radius));

  // Sur son côté, le chemin est vide.
  return openWay?.[0] ?? null;
};

const canGoRound = (enemy: Enemy, { waveNumber, player }: GameState): boolean => {
  const takesSide = SURROUND.kinds.includes(enemy.kind) && !isPathCutter(enemy);
  const isFarFromPlayer = distanceBetween(enemy.position, player.position) > SURROUND.straightWalkRange;

  return waveNumber >= SURROUND.firstWave && takesSide && isFarFromPlayer;
};

const placesAround = (player: Point): Point[] =>
  EIGHT_DIRECTIONS.map((direction) => addPoints(player, vectorTowards({ x: 0, y: 0 }, direction, SURROUND.ringRadius)));

// Les deux chemins jusqu'au côté de l'ennemi, le plus court en premier. Un chemin est une suite de places voisines, sans
// celle où est l'ennemi.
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

// Les coureurs qui prennent un côté ont tous un numéro impair : sans la division, ils n'auraient que quatre des huit côtés.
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
