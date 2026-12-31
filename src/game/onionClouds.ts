import { ONION_CLOUD, PLAYER } from "./config";
import { addPoints, distanceBetween, vectorTowards } from "./geometry";
import { lostLayersOf } from "./layers";
import { nextRandom } from "./random";
import { Enemy, FlyingOnionCloud, GameEvent, GameState, OnionCloud, Point, StepResult, StuckOnionCloud } from "./state";
import { tickDown } from "./tickDown";

/** La mascotte pleure tant qu'un nuage est collé à elle : ses tirs partent alors à côté de sa visée. */
export const isCrying = ({ onionClouds }: GameState): boolean => onionClouds.some(({ phase }) => phase === "stuck");

/** La vitesse d'un tir qui part à côté de la visée, d'un écart tiré au hasard. */
export const scatterVelocity = (velocity: Point, randomState: number): { velocity: Point; randomState: number } => {
  const roll = nextRandom(randomState);
  const deviation = (2 * roll.value - 1) * ONION_CLOUD.scatter;
  // Sans angle : sinus et cosinus peuvent varier d'un moteur à l'autre.
  const aim = { x: velocity.x - velocity.y * deviation, y: velocity.y + velocity.x * deviation };
  const speed = distanceBetween({ x: 0, y: 0 }, velocity);

  return { velocity: vectorTowards({ x: 0, y: 0 }, aim, speed), randomState: roll.randomState };
};

/** Les nuages collés à la mascotte s'usent, et ceux en vol avancent vers elle : l'un d'eux qui la touche s'y colle. */
export const moveOnionClouds = (state: GameState): StepResult => {
  const { position } = state.player;
  const onionClouds: OnionCloud[] = [];
  const events: GameEvent[] = [];

  for (const cloud of state.onionClouds) {
    if (cloud.phase === "stuck") {
      onionClouds.push(...wornOffCloud(cloud));
      continue;
    }

    const flown = flownCloud(cloud, position);
    if (distanceBetween(flown.position, position) > PLAYER.radius) {
      onionClouds.push(flown);
      continue;
    }

    onionClouds.push({ id: cloud.id, phase: "stuck", ticksLeft: ONION_CLOUD.stuckTicks });
    events.push({ type: "onionCloudCaughtPlayer", position });
  }

  return { state: { ...state, onionClouds }, events };
};

/** Un oignon lâche son seul nuage, là où il se tient, quand il perd sa première couche, même du coup qui le tue. */
export const releaseOnionClouds = (state: GameState): StepResult => {
  const releasers = state.enemies.filter(isDueToReleaseCloud);
  const clouds: OnionCloud[] = releasers.map(({ position }, index) => ({ id: state.nextId + index, phase: "flying", position }));
  const events: GameEvent[] = releasers.map(({ position }) => ({ type: "onionCloudReleased", position }));
  const enemies = state.enemies.map((enemy) => (releasers.includes(enemy) ? { ...enemy, hasReleasedCloud: true } : enemy));

  return { state: { ...state, nextId: state.nextId + clouds.length, enemies, onionClouds: [...state.onionClouds, ...clouds] }, events };
};

const isDueToReleaseCloud = (enemy: Enemy): boolean => !enemy.hasReleasedCloud && lostLayersOf(enemy) > 0;

const wornOffCloud = (cloud: StuckOnionCloud): StuckOnionCloud[] => {
  const ticksLeft = tickDown(cloud.ticksLeft);

  return ticksLeft > 0 ? [{ ...cloud, ticksLeft }] : [];
};

const flownCloud = (cloud: FlyingOnionCloud, player: Point): FlyingOnionCloud => ({
  ...cloud,
  position: addPoints(cloud.position, vectorTowards(cloud.position, player, ONION_CLOUD.speed)),
});
