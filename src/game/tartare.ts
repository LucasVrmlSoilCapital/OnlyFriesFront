import { ENEMIES, UPGRADES } from "./config";
import { circlesTouch } from "./geometry";
import { wearOffZones } from "./groundZones";
import { Enemy, GameState, StepResult, TartarePuddle } from "./state";

export const dissipateTartarePuddles = (state: GameState): StepResult => ({
  state: { ...state, tartarePuddles: wearOffZones(state.tartarePuddles) },
  events: [],
});

/** With the tartare, each beaten vegetable, except bosses, leaves a puddle where it falls. */
export const leaveTartarePuddles = (state: GameState): StepResult => {
  if (state.upgrades.tartare === 0) {
    return { state, events: [] };
  }

  const defeatedNonBosses = state.enemies.filter(({ kind, health }) => health <= 0 && !ENEMIES[kind].isBoss);
  const puddles = defeatedNonBosses.map(({ position }, index) => ({ id: state.nextId + index, position, ticksLeft: UPGRADES.tartare.puddleTicks }));

  return { state: { ...state, nextId: state.nextId + puddles.length, tartarePuddles: [...state.tartarePuddles, ...puddles] }, events: [] };
};

/** A boss crosses the puddles without slowing down. */
export const isSlowedByTartare = ({ kind, position }: Enemy, puddles: TartarePuddle[]): boolean => {
  if (ENEMIES[kind].isBoss) {
    return false;
  }

  const enemyCircle = { position, radius: ENEMIES[kind].radius };

  return puddles.some((puddle) => circlesTouch(enemyCircle, { position: puddle.position, radius: UPGRADES.tartare.radius }));
};
