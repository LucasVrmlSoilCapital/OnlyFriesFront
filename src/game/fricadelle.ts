import { PLAYER, UPGRADES } from "./config";
import { hurtEnemies, isHitBy } from "./enemyHits";
import { addPoints, circlesTouch, distanceBetween, vectorTowards } from "./geometry";
import { Enemy, FricadelleShot, GameEvent, GameState, Point } from "./state";

/** The fricadelle leaving the mascot's hand, thrown in the direction of `velocity`. */
export const thrownFricadelle = (id: number, position: Point, velocity: Point): FricadelleShot => ({
  id,
  kind: "fricadelle",
  position,
  velocity,
  reachLeft: UPGRADES.fricadelle.reach,
  isReturning: false,
  piercedEnemyIds: [],
});

/** True when no thrown fricadelle is flying. Irrelevant for a mascot who holds another weapon. */
export const isFricadelleInHand = ({ shots }: Pick<GameState, "shots">): boolean => !shots.some(({ kind }) => kind === "fricadelle");

/** True when the fricadelle, at the end of its reach, is about to head back to the mascot. */
export const isTurningBack = ({ isReturning, reachLeft }: FricadelleShot): boolean => !isReturning && reachLeft === 0;

/** The blast of the special fricadelle, which hurts the vegetables around `position`. */
export const burstAround = (position: Point, enemies: Enemy[]): { enemies: Enemy[]; events: GameEvent[] } => {
  const { burstRadius, burstDamage } = UPGRADES.fricadelleSpeciale;
  const hitEnemies = enemies.filter((enemy) => isHitBy(enemy, { position, radius: burstRadius }));

  const hitResult = hurtEnemies(enemies, hitEnemies, burstDamage);
  const burst: GameEvent = { type: "fricadelleBurst", position, radius: burstRadius };

  return { enemies: hitResult.enemies, events: [burst, ...hitResult.events] };
};

/** The fricadelle after one tick of flight: straight on up to its reach, then toward the mascot, wherever she is. */
export const advancedFricadelle = (
  fricadelle: FricadelleShot,
  { player, boostTicks, upgrades }: Pick<GameState, "player" | "boostTicks" | "upgrades">,
): FricadelleShot => {
  const speed = boostTicks.samurai > 0 ? UPGRADES.fricadelle.samuraiSpeed : UPGRADES.fricadelle.speed;
  // On the way back, it can hit again the vegetables it already went through.
  const turnedFricadelle = isTurningBack(fricadelle) ? { ...fricadelle, isReturning: true, piercedEnemyIds: [] } : fricadelle;

  const returnSpeed = upgrades.fricadelleSpeciale > 0 ? speed * UPGRADES.fricadelleSpeciale.returnSpeedFactor : speed;

  return turnedFricadelle.isReturning ? flownBack(turnedFricadelle, player.position, returnSpeed) : flownOut(turnedFricadelle, speed);
};

export const isBackInHand = ({ isReturning, position }: FricadelleShot, playerPosition: Point): boolean =>
  isReturning && circlesTouch({ position, radius: UPGRADES.fricadelle.radius }, { position: playerPosition, radius: PLAYER.radius });

const flownBack = (fricadelle: FricadelleShot, playerPosition: Point, speed: number): FricadelleShot => {
  const stepLength = Math.min(speed, distanceBetween(fricadelle.position, playerPosition));
  const velocity = vectorTowards(fricadelle.position, playerPosition, stepLength);

  return { ...fricadelle, position: addPoints(fricadelle.position, velocity), velocity };
};

const flownOut = (fricadelle: FricadelleShot, speed: number): FricadelleShot => {
  const stepLength = Math.min(speed, fricadelle.reachLeft);
  const velocity = vectorTowards({ x: 0, y: 0 }, fricadelle.velocity, stepLength);

  return { ...fricadelle, position: addPoints(fricadelle.position, velocity), velocity, reachLeft: fricadelle.reachLeft - stepLength };
};
