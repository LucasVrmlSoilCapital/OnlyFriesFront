import { ONION_CLOUD, PLAYER } from "./config";
import { addPoints, distanceBetween, vectorTowards } from "./geometry";
import { lostLayersOf } from "./layers";
import { nextRandom } from "./random";
import { Enemy, FlyingOnionCloud, GameEvent, GameState, OnionCloud, Point, StepResult, StuckOnionCloud } from "./state";
import { tickDown } from "./tickDown";

/** The mascot cries while a cloud is stuck to her: her shots then go off beside her aim. */
export const isCrying = ({ onionClouds }: GameState): boolean => onionClouds.some(({ phase }) => phase === "stuck");

/** The velocity of a shot that goes off beside the aim, by a randomly drawn offset. */
export const scatterVelocity = (velocity: Point, randomState: number): { velocity: Point; randomState: number } => {
  const roll = nextRandom(randomState);
  const deviation = (2 * roll.value - 1) * ONION_CLOUD.scatter;
  // With no angle: sine and cosine can differ from one engine to another.
  const aim = { x: velocity.x - velocity.y * deviation, y: velocity.y + velocity.x * deviation };
  const speed = distanceBetween({ x: 0, y: 0 }, velocity);

  return { velocity: vectorTowards({ x: 0, y: 0 }, aim, speed), randomState: roll.randomState };
};

/** The clouds stuck to the mascot wear off, and those in flight move toward her: one that touches her sticks to her. */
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

/** An onion lets go its only cloud, where it stands, when it loses its first layer, even from the hit that kills it. */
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
