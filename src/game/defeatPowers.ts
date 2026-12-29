import { AMMUNITION, ENEMIES } from "./config";
import { createEnemy, healthAtWave, RING_AIMS } from "./enemies";
import { moveWithinMap, vectorTowards } from "./geometry";
import { Enemy, EnemyShot, GameState, StepResult } from "./state";

/** Ce que les légumes battus pendant ce tick laissent derrière eux, avant qu'ils quittent la partie. */
export const unleashDefeatPowers = (state: GameState): StepResult => {
  const defeated = state.enemies.filter((enemy) => enemy.health <= 0);
  const burstShots = defeated.flatMap(burstOf);
  const released = defeated.flatMap(releasedBy).map((enemy) => ({ ...enemy, health: healthAtWave(enemy.kind, state.waveNumber) }));
  const firstEnemyId = state.nextId + burstShots.length;

  const newShots = burstShots.map((shot, index) => ({ id: state.nextId + index, ...shot }));
  const newEnemies = released.map((enemy, index) => createEnemy({ id: firstEnemyId + index, ...enemy }));

  return {
    state: {
      ...state,
      nextId: firstEnemyId + released.length,
      enemies: [...state.enemies, ...newEnemies],
      enemyShots: [...state.enemyShots, ...newShots],
    },
    events: [],
  };
};

const burstOf = ({ kind, position }: Enemy): Omit<EnemyShot, "id">[] => {
  const { power } = ENEMIES[kind];
  if (power?.type !== "burst") {
    return [];
  }

  const { speed, reachTicks } = AMMUNITION[power.ammunition];

  return RING_AIMS.map((aim) => ({
    kind: power.ammunition,
    position,
    velocity: vectorTowards({ x: 0, y: 0 }, aim, speed),
    ticksLeft: reachTicks,
  }));
};

// Trois directions à un tiers de tour l'une de l'autre, sans sinus ni cosinus.
const RELEASE_AIMS = [{ x: 0, y: -1 }, { x: 7, y: 4 }, { x: -7, y: 4 }];
const RELEASE_DISTANCE = 30;
/** Le nombre de légumes que libère un légume qui se divise. */
export const SPLIT_COUNT = RELEASE_AIMS.length;

const releasedBy = ({ kind, position }: Enemy) => {
  const { power } = ENEMIES[kind];
  if (power?.type !== "split") {
    return [];
  }

  const { radius } = ENEMIES[power.into];

  return RELEASE_AIMS.map((aim) => {
    const offset = vectorTowards({ x: 0, y: 0 }, aim, RELEASE_DISTANCE);

    return { kind: power.into, position: moveWithinMap({ position, radius }, offset) };
  });
};
