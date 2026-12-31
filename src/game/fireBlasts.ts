import { ENEMIES, FIRE_BLAST, FIRE_TRAIL } from "./config";
import { fillVitaminsForOneTick, fillVitaminsInZones, isTouchingZone, wearOffZones } from "./groundZones";
import { Enemy, GameEvent, GameState, StepResult } from "./state";

export const dissipateFireBlasts = (state: GameState): StepResult => ({
  state: { ...state, fireBlasts: wearOffZones(state.fireBlasts) },
  events: [],
});

/** Un piment allume un rond de feu autour de lui au dernier tick de sa charge. */
export const lightFireBlasts = (state: GameState): StepResult => {
  const enemiesLightingBlast = state.enemies.filter(isLightingBlast);
  const blasts = enemiesLightingBlast.map(({ position }, index) => ({ id: state.nextId + index, position, ticksLeft: FIRE_BLAST.burnTicks }));

  const events: GameEvent[] = blasts.map(({ position }) => ({ type: "fireBlastLit", position }));

  return { state: { ...state, nextId: state.nextId + blasts.length, fireBlasts: [...state.fireBlasts, ...blasts] }, events };
};

/** Les ronds de feu et les traînées ne s'additionnent pas : sur un rond de feu, lui seul compte. */
export const burnInFires = (state: GameState): StepResult => {
  const isInBlast = isTouchingZone(state.player.position, state.fireBlasts, FIRE_BLAST.radius);

  return isInBlast
    ? fillVitaminsForOneTick(state, FIRE_BLAST.vitaminsPerSecond)
    : fillVitaminsInZones(state, state.trailFlames, FIRE_TRAIL);
};

const isLightingBlast = ({ kind, dash }: Enemy): boolean => {
  const { power } = ENEMIES[kind];

  return power?.type === "dash" && power.leavesFire === true && dash?.phase === "dashing" && dash.ticksLeft === 1;
};
