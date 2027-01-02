import { ENEMIES } from "./config";
import { createEnemy, healthAtWave } from "./enemies";
import { moveWithinMap, vectorTowards } from "./geometry";
import { Enemy, GameState, StepResult } from "./state";

// One pea per direction around the boss, without sine or cosine.
const GUARD_AIMS = [{ x: 4, y: 0 }, { x: 2, y: 3 }, { x: -2, y: 3 }, { x: -4, y: 0 }, { x: -2, y: -3 }, { x: 2, y: -3 }];
const GUARD_GAP = 4;

/** The wounded sprout calls its guard: peas arrive around it. */
export const callGuard = (state: GameState): StepResult => {
  const callers = state.enemies.filter(isCallingGuard);
  if (callers.length === 0) {
    return { state, events: [] };
  }

  const callingBossIds = new Set(callers.map(({ id }) => id));
  const enemies = state.enemies.map((enemy) => (callingBossIds.has(enemy.id) ? { ...enemy, hasCalledGuard: true } : enemy));
  const peas = callers
    .flatMap(guardPlaces)
    .map((position, index) =>
      createEnemy({ id: state.nextId + index, kind: "pea", position, health: healthAtWave("pea", state.waveNumber) }),
    );

  return { state: { ...state, nextId: state.nextId + peas.length, enemies: [...enemies, ...peas] }, events: [] };
};

const isCallingGuard = ({ kind, health, maxHealth, hasCalledGuard }: Enemy): boolean => {
  const { guardCall } = ENEMIES[kind];

  return guardCall !== undefined && !hasCalledGuard && health > 0 && health <= maxHealth * guardCall.atHealthShare;
};

const guardPlaces = ({ kind, position }: Enemy) => {
  const { radius } = ENEMIES.pea;
  const distance = ENEMIES[kind].radius + radius + GUARD_GAP;

  return GUARD_AIMS.map((aim) =>
    moveWithinMap({ position, radius }, vectorTowards({ x: 0, y: 0 }, aim, distance)),
  );
};
