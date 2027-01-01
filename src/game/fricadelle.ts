import { PLAYER, UPGRADES } from "./config";
import { addPoints, circlesTouch, distanceBetween, vectorTowards } from "./geometry";
import { FricadelleShot, GameState, Point } from "./state";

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

/** La fricadelle après un tick de vol : tout droit jusqu'à sa portée, puis vers la mascotte, où qu'elle soit. */
export const advancedFricadelle = (fricadelle: FricadelleShot, { player, boostTicks }: Pick<GameState, "player" | "boostTicks">): FricadelleShot => {
  const speed = boostTicks.samurai > 0 ? UPGRADES.fricadelle.samuraiSpeed : UPGRADES.fricadelle.speed;
  const isTurningBack = !fricadelle.isReturning && fricadelle.reachLeft === 0;
  // Au retour, elle peut de nouveau toucher les légumes déjà traversés.
  const turnedFricadelle = isTurningBack ? { ...fricadelle, isReturning: true, piercedEnemyIds: [] } : fricadelle;

  return turnedFricadelle.isReturning ? flownBack(turnedFricadelle, player.position, speed) : flownOut(turnedFricadelle, speed);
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
