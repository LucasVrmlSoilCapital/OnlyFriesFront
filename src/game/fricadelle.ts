import { PLAYER, UPGRADES } from "./config";
import { hurtEnemies, isHitBy } from "./enemyHits";
import { addPoints, circlesTouch, distanceBetween, vectorTowards } from "./geometry";
import { Enemy, FricadelleShot, GameEvent, GameState, Point } from "./state";

/** La fricadelle qui quitte la main de la mascotte, lancée dans la direction de `velocity`. */
export const thrownFricadelle = (id: number, position: Point, velocity: Point): FricadelleShot => ({
  id,
  kind: "fricadelle",
  position,
  velocity,
  reachLeft: UPGRADES.fricadelle.reach,
  isReturning: false,
  piercedEnemyIds: [],
});

/** Vrai quand aucune fricadelle lancée ne vole. Sans objet pour la mascotte qui tient une autre arme. */
export const isFricadelleInHand = ({ shots }: Pick<GameState, "shots">): boolean => !shots.some(({ kind }) => kind === "fricadelle");

/** Vrai quand la fricadelle, au bout de sa portée, va repartir vers la mascotte. */
export const isTurningBack = ({ isReturning, reachLeft }: FricadelleShot): boolean => !isReturning && reachLeft === 0;

/** L'éclat de la fricadelle spéciale, qui blesse les légumes autour de `position`. */
export const burstAround = (position: Point, enemies: Enemy[]): { enemies: Enemy[]; events: GameEvent[] } => {
  const { burstRadius, burstDamage } = UPGRADES.fricadelleSpeciale;
  const hitEnemies = enemies.filter((enemy) => isHitBy(enemy, { position, radius: burstRadius }));

  const hitResult = hurtEnemies(enemies, hitEnemies, burstDamage);
  const burst: GameEvent = { type: "fricadelleBurst", position, radius: burstRadius };

  return { enemies: hitResult.enemies, events: [burst, ...hitResult.events] };
};

/** La fricadelle après un tick de vol : tout droit jusqu'à sa portée, puis vers la mascotte, où qu'elle soit. */
export const advancedFricadelle = (
  fricadelle: FricadelleShot,
  { player, boostTicks, upgrades }: Pick<GameState, "player" | "boostTicks" | "upgrades">,
): FricadelleShot => {
  const speed = boostTicks.samurai > 0 ? UPGRADES.fricadelle.samuraiSpeed : UPGRADES.fricadelle.speed;
  // Au retour, elle peut de nouveau toucher les légumes déjà traversés.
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
