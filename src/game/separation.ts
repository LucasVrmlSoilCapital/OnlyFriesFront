import { ENEMIES } from "./config";
import { distanceBetween, moveWithinMap, vectorTowards } from "./geometry";
import { isAirborne } from "./jump";
import { Enemy, GameState, Point, StepResult } from "./state";

/** Écarte les ennemis qui se chevauchent, paire par paire et dans l'ordre de la liste. */
export const separateEnemies = (state: GameState): StepResult => {
  const enemies = [...state.enemies];

  for (let first = 0; first < enemies.length; first++) {
    pushApartFromFollowing(enemies, first);
  }

  return { state: { ...state, enemies }, events: [] };
};

// Modifie la liste reçue : la copie de l'état, jamais l'état lui-même.
const pushApartFromFollowing = (enemies: Enemy[], first: number) => {
  for (let second = first + 1; second < enemies.length; second++) {
    [enemies[first], enemies[second]] = pushedApart(enemies[first], enemies[second]);
  }
};

const pushedApart = (first: Enemy, second: Enemy): [Enemy, Enemy] => {
  const minimumDistance = ENEMIES[first.kind].radius + ENEMIES[second.kind].radius;
  const distance = distanceBetween(first.position, second.position);
  if (distance >= minimumDistance || isAirborne(first) || isAirborne(second)) {
    return [first, second];
  }

  const halfOverlap = (minimumDistance - distance) / 2;
  const away = awayFrom(first.position, second.position, halfOverlap);

  return [movedBy(first, { x: -away.x, y: -away.y }), movedBy(second, away)];
};

// Deux ennemis au même endroit n'ont pas de direction : ils s'écartent le long de l'axe x.
const awayFrom = (from: Point, to: Point, length: number): Point =>
  distanceBetween(from, to) === 0 ? { x: length, y: 0 } : vectorTowards(from, to, length);

const movedBy = (enemy: Enemy, offset: Point): Enemy => {
  const circle = { position: enemy.position, radius: ENEMIES[enemy.kind].radius };

  return { ...enemy, position: moveWithinMap(circle, offset) };
};
