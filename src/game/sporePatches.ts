import { ENEMIES, SPORE_PATCH, TICKS_PER_SECOND, VITAMINS } from "./config";
import { distanceBetween } from "./geometry";
import { isTouchingZone, wearOffZones } from "./groundZones";
import { GameState, SporePatch, StepResult } from "./state";
import { tickDown } from "./tickDown";

/** Passée l'alerte, la plaque est éclose : ses spores font monter les vitamines. */
export const isBloomed = ({ ticksLeft }: SporePatch): boolean => ticksLeft <= SPORE_PATCH.bloomTicks;

export const dissipateSporePatches = (state: GameState): StepResult => ({
  state: { ...state, sporePatches: wearOffZones(state.sporePatches) },
  events: [],
});

/** Un champignon prêt, avec la mascotte à portée, sème une plaque là où elle se tient. */
export const sowSporePatches = (state: GameState): StepResult => {
  let { nextId } = state;
  const sporePatches = [...state.sporePatches];
  const target = state.player.position;

  const enemies = state.enemies.map((enemy) => {
    const { gun } = ENEMIES[enemy.kind];
    if (gun?.type !== "spores") {
      return enemy;
    }

    const cooldown = tickDown(enemy.gunCooldownTicks);
    if (cooldown > 0 || distanceBetween(enemy.position, target) > gun.range) {
      return { ...enemy, gunCooldownTicks: cooldown };
    }

    sporePatches.push({ id: nextId++, position: target, ticksLeft: SPORE_PATCH.warningTicks + SPORE_PATCH.bloomTicks });

    return { ...enemy, gunCooldownTicks: gun.cooldownTicks };
  });

  return { state: { ...state, nextId, enemies, sporePatches }, events: [] };
};

/**
 * Dans une plaque éclose, les vitamines montent, même sous la protection qui suit un coup, et sans la déclencher.
 */
export const breatheSpores = (state: GameState): StepResult => {
  const { player } = state;
  if (!isTouchingZone(player.position, state.sporePatches.filter(isBloomed), SPORE_PATCH.radius)) {
    return { state, events: [] };
  }

  const vitamins = Math.min(VITAMINS.full, player.vitamins + vitaminsOfTick(state.tick));

  return { state: { ...state, player: { ...player, vitamins } }, events: [] };
};

// Des vitamines entières : sur une seconde, les parts des ticks font `vitaminsPerSecond` au total.
const vitaminsOfTick = (tick: number): number => vitaminsUpTo(tick) - vitaminsUpTo(tick - 1);

const vitaminsUpTo = (tick: number): number => Math.floor((tick * SPORE_PATCH.vitaminsPerSecond) / TICKS_PER_SECOND);
