import { UPGRADES } from "./config";
import { hurtEnemies, isHitBy } from "./enemyHits";
import { wearOffZones } from "./groundZones";
import { Enemy, GameState, PiliPiliFlame, StepResult } from "./state";
import { tickDown } from "./tickDown";

export const dissipatePiliPiliFlames = (state: GameState): StepResult => ({
  state: { ...state, piliPiliFlames: wearOffZones(state.piliPiliFlames) },
  events: [],
});

/** Avec le pili-pili, la mascotte qui sprinte pose un feu là où elle est, à intervalles réguliers. */
export const layPiliPiliFlames = (state: GameState): StepResult => {
  const { upgrades, player, tick, nextId } = state;
  const isLayingFlame = upgrades.piliPili > 0 && player.isSprinting && tick % UPGRADES.piliPili.ticksBetweenFlames === 0;
  if (!isLayingFlame) {
    return { state, events: [] };
  }

  const flame = { id: nextId, position: player.position, ticksLeft: UPGRADES.piliPili.burnTicks };

  return { state: { ...state, nextId: nextId + 1, piliPiliFlames: [...state.piliPiliFlames, flame] }, events: [] };
};

/** Les flammes du pili-pili brûlent les légumes qui les touchent, jamais la mascotte. */
export const burnInPiliPiliFlames = (state: GameState): StepResult => {
  const cooledEnemies = state.enemies.map((enemy) => ({ ...enemy, burnCooldownTicks: tickDown(enemy.burnCooldownTicks) }));
  const burntEnemies = cooledEnemies.filter((enemy) => enemy.burnCooldownTicks === 0 && isInFlames(enemy, state.piliPiliFlames));
  const { enemies, events } = hurtEnemies(cooledEnemies, burntEnemies, UPGRADES.piliPili.burnDamage);

  return { state: { ...state, enemies: startBurnCooldowns(enemies, burntEnemies) }, events };
};

// Plusieurs flammes ne s'additionnent pas.
const isInFlames = (enemy: Enemy, flames: PiliPiliFlame[]): boolean =>
  flames.some(({ position }) => isHitBy(enemy, { position, radius: UPGRADES.piliPili.radius }));

const startBurnCooldowns = (enemies: Enemy[], burntEnemies: Enemy[]): Enemy[] => {
  const burntIds = new Set(burntEnemies.map((enemy) => enemy.id));

  return enemies.map((enemy) =>
    burntIds.has(enemy.id) ? { ...enemy, burnCooldownTicks: UPGRADES.piliPili.ticksBetweenBurns } : enemy,
  );
};
