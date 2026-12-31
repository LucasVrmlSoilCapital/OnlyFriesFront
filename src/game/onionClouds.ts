import { ONION_CLOUD, PLAYER } from "./config";
import { circlesTouch, distanceBetween, vectorTowards } from "./geometry";
import { wearOffZones } from "./groundZones";
import { lostLayersOf } from "./layers";
import { nextRandom } from "./random";
import { Enemy, GameEvent, GameState, OnionCloud, Point, StepResult } from "./state";
import { tickDown } from "./tickDown";

/** Les nuages que portent les oignons. Ils ne s'effacent pas : leur temps reste entier. */
export const carriedOnionCloudsOf = (enemies: Enemy[]): OnionCloud[] =>
  enemies
    .filter((enemy) => lostLayersOf(enemy) > 0)
    .map((enemy) => onionCloudAt(enemy, { id: enemy.id, lostLayers: lostLayersOf(enemy) }));

/** La mascotte pleure dans un nuage et quelque temps après : ses tirs partent alors à côté de sa visée. */
export const isCrying = (state: GameState): boolean => isInOnionCloud(state) || state.player.tearsTicksLeft > 0;

/** La vitesse d'un tir qui part à côté de la visée, d'un écart tiré au hasard. */
export const scatterVelocity = (velocity: Point, randomState: number): { velocity: Point; randomState: number } => {
  const roll = nextRandom(randomState);
  const deviation = (2 * roll.value - 1) * ONION_CLOUD.scatter;
  // Sans angle : sinus et cosinus peuvent varier d'un moteur à l'autre.
  const aim = { x: velocity.x - velocity.y * deviation, y: velocity.y + velocity.x * deviation };
  const speed = distanceBetween({ x: 0, y: 0 }, velocity);

  return { velocity: vectorTowards({ x: 0, y: 0 }, aim, speed), randomState: roll.randomState };
};

export const updateTears = (state: GameState): StepResult => {
  const tearsTicksLeft = isInOnionCloud(state) ? ONION_CLOUD.tearsTicks : tickDown(state.player.tearsTicksLeft);

  return { state: { ...state, player: { ...state.player, tearsTicksLeft } }, events: [] };
};

export const dissipateOnionClouds = (state: GameState): StepResult => ({
  state: { ...state, onionClouds: wearOffZones(state.onionClouds) },
  events: [],
});

/** Un oignon battu laisse au sol le nuage qu'il portait. */
export const leaveCloudsOfDefeatedOnions = (state: GameState): StepResult => {
  const carriers = state.enemies.filter((enemy) => enemy.health <= 0 && enemy.lostLayersWithCloud > 0);
  const clouds = carriers.map((enemy, index) =>
    onionCloudAt(enemy, { id: state.nextId + index, lostLayers: enemy.lostLayersWithCloud }),
  );

  return { state: { ...state, nextId: state.nextId + clouds.length, onionClouds: [...state.onionClouds, ...clouds] }, events: [] };
};

/** Retient la taille de chaque nuage porté et annonce ceux qui naissent ou grandissent. */
export const recordOnionCloudGrowth = (state: GameState): StepResult => {
  const events: GameEvent[] = state.enemies
    .filter((enemy) => enemy.health > 0 && lostLayersOf(enemy) > enemy.lostLayersWithCloud)
    .map(({ position }) => ({ type: "onionCloudGrew", position }));
  const enemies = state.enemies.map((enemy) =>
    enemy.health > 0 ? { ...enemy, lostLayersWithCloud: lostLayersOf(enemy) } : enemy,
  );

  return { state: { ...state, enemies }, events };
};

const onionCloudAt = ({ position }: Enemy, { id, lostLayers }: { id: number; lostLayers: number }): OnionCloud => ({
  id,
  position,
  radius: ONION_CLOUD.radiusByLostLayers[lostLayers - 1],
  ticksLeft: ONION_CLOUD.ticks,
});

const isInOnionCloud = ({ player, enemies, onionClouds }: GameState): boolean => {
  const playerCircle = { position: player.position, radius: PLAYER.radius };

  return [...onionClouds, ...carriedOnionCloudsOf(enemies)].some((cloud) => circlesTouch(playerCircle, cloud));
};
