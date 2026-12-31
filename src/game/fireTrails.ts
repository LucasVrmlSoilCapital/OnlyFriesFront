import { ENEMIES, FIRE_TRAIL } from "./config";
import { fillVitaminsInZones, wearOffZones } from "./groundZones";
import { Enemy, GameEvent, GameState, StepResult } from "./state";

export const dissipateFireTrails = (state: GameState): StepResult => ({
  state: { ...state, trailFlames: wearOffZones(state.trailFlames) },
  events: [],
});

/** Un piment qui charge pose un feu là où il est, à intervalles réguliers. */
export const layFireTrails = (state: GameState): StepResult => {
  const enemiesLayingFlame = state.enemies.filter(isLayingFlame);
  const flames = enemiesLayingFlame.map(({ position }, index) => ({ id: state.nextId + index, position, ticksLeft: FIRE_TRAIL.burnTicks }));

  const events: GameEvent[] = enemiesLayingFlame.filter(isStartingDash).map(({ position }) => ({ type: "fireTrailLit", position }));

  return { state: { ...state, nextId: state.nextId + flames.length, trailFlames: [...state.trailFlames, ...flames] }, events };
};

export const burnInFireTrails = (state: GameState): StepResult => fillVitaminsInZones(state, state.trailFlames, FIRE_TRAIL);

// Le premier pas de la charge pose un feu, puis un pas sur `ticksBetweenFlames`.
const isLayingFlame = ({ kind, dash }: Enemy): boolean => {
  const { power } = ENEMIES[kind];
  if (power?.type !== "dash" || !power.leavesFire || dash?.phase !== "dashing") {
    return false;
  }

  return (power.dashTicks - dash.ticksLeft) % FIRE_TRAIL.ticksBetweenFlames === 0;
};

const isStartingDash = ({ kind, dash }: Enemy): boolean => {
  const { power } = ENEMIES[kind];

  return power?.type === "dash" && dash?.ticksLeft === power.dashTicks;
};
