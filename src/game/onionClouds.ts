import { ONION_CLOUD, PLAYER } from "./config";
import { circlesTouch, distanceBetween, vectorTowards } from "./geometry";
import { lostLayersOf } from "./layers";
import { nextRandom } from "./random";
import { GameEvent, GameState, Point, StepResult } from "./state";
import { tickDown } from "./tickDown";

export const isInOnionCloud = ({ player, onionClouds }: GameState): boolean =>
  onionClouds.some(({ position }) =>
    circlesTouch({ position: player.position, radius: PLAYER.radius }, { position, radius: ONION_CLOUD.radius }),
  );

/** La vitesse d'un tir qui part à côté de la visée, d'un écart tiré au hasard. */
export const scatterVelocity = (velocity: Point, randomState: number): { velocity: Point; randomState: number } => {
  const roll = nextRandom(randomState);
  const deviation = (2 * roll.value - 1) * ONION_CLOUD.scatter;
  // Sans angle : sinus et cosinus peuvent varier d'un moteur à l'autre.
  const aim = { x: velocity.x - velocity.y * deviation, y: velocity.y + velocity.x * deviation };
  const speed = distanceBetween({ x: 0, y: 0 }, velocity);

  return { velocity: vectorTowards({ x: 0, y: 0 }, aim, speed), randomState: roll.randomState };
};

export const dissipateOnionClouds = (state: GameState): StepResult => {
  const onionClouds = state.onionClouds
    .map((cloud) => ({ ...cloud, ticksLeft: tickDown(cloud.ticksLeft) }))
    .filter((cloud) => cloud.ticksLeft > 0);

  return { state: { ...state, onionClouds }, events: [] };
};

/** Un oignon qui a perdu une couche pendant ce tick laisse un nuage là où il se tient. */
export const releaseOnionClouds = (state: GameState): StepResult => {
  const peeled = state.enemies.filter((enemy) => lostLayersOf(enemy) > enemy.lostLayersWithCloud);
  const clouds = peeled.map(({ position }, index) => ({ id: state.nextId + index, position, ticksLeft: ONION_CLOUD.ticks }));
  const enemies = state.enemies.map((enemy) => ({ ...enemy, lostLayersWithCloud: lostLayersOf(enemy) }));

  const events: GameEvent[] = clouds.map(({ position }) => ({ type: "onionCloudReleased", position }));

  return {
    state: { ...state, nextId: state.nextId + clouds.length, enemies, onionClouds: [...state.onionClouds, ...clouds] },
    events,
  };
};
