import { ENEMIES } from "./config";
import { distanceBetween, moveWithinMap, vectorTowards } from "./geometry";
import { isAirborne } from "./jump";
import { Enemy, GameState, Point, StepResult } from "./state";

/** Pushes overlapping enemies apart, pair by pair and in list order. */
export const separateEnemies = (state: GameState): StepResult => {
  const enemies = [...state.enemies];

  for (let first = 0; first < enemies.length; first++) {
    pushApartFromFollowing(enemies, first);
  }

  return { state: { ...state, enemies }, events: [] };
};

// Modifies the list it receives: the copy of the state, never the state itself.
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

// Two enemies at the same spot have no direction: they move apart along the x axis.
const awayFrom = (from: Point, to: Point, length: number): Point =>
  distanceBetween(from, to) === 0 ? { x: length, y: 0 } : vectorTowards(from, to, length);

const movedBy = (enemy: Enemy, offset: Point): Enemy => {
  const circle = { position: enemy.position, radius: ENEMIES[enemy.kind].radius };

  return { ...enemy, position: moveWithinMap(circle, offset) };
};
