import { ENEMIES, SPORE_PATCH, TICKS_PER_SECOND } from "./config";
import { fillVitaminsForOneTick, isTouchingZone, wearOffZones } from "./groundZones";
import { positionAfter } from "./player";
import { GameState, SporeExposure, SporePatch, StepResult } from "./state";
import { tickDown } from "./tickDown";

/** Passée l'alerte, la plaque est éclose : ses spores font monter les vitamines. */
export const isBloomed = ({ ticksLeft }: SporePatch): boolean => ticksLeft <= SPORE_PATCH.bloomTicks;

/** Zéro hors des spores, un à l'entrée, puis un de plus à chaque seconde passée dedans. */
export const sporeDamageLevelOf = (exposure: SporeExposure | null): number => {
  if (exposure === null || exposure.ticksOutside > 0) {
    return 0;
  }

  // La première seconde dans les spores va du premier au soixantième tick.
  return 1 + Math.floor((exposure.ticksInside - 1) / TICKS_PER_SECOND);
};

export const dissipateSporePatches = (state: GameState): StepResult => ({
  state: { ...state, sporePatches: wearOffZones(state.sporePatches) },
  events: [],
});

/** Un champignon prêt sème, de toute distance, une plaque là où la mascotte sera à l'éclosion si elle continue ainsi. */
export const sowSporePatches = (state: GameState): StepResult => {
  let { nextId } = state;
  const sporePatches = [...state.sporePatches];
  const { player } = state;
  const patchPosition = positionAfter(player, SPORE_PATCH.warningTicks);

  const enemies = state.enemies.map((enemy) => {
    const { gun } = ENEMIES[enemy.kind];
    if (gun?.type !== "spores") {
      return enemy;
    }

    const cooldown = tickDown(enemy.gunCooldownTicks);
    if (cooldown > 0) {
      return { ...enemy, gunCooldownTicks: cooldown };
    }

    sporePatches.push({ id: nextId++, position: patchPosition, ticksLeft: SPORE_PATCH.warningTicks + SPORE_PATCH.bloomTicks });

    return { ...enemy, gunCooldownTicks: gun.cooldownTicks };
  });

  return { state: { ...state, nextId, enemies, sporePatches }, events: [] };
};

/**
 * Dans une plaque éclose, les vitamines montent, d'autant plus vite que la mascotte y a passé de temps, même sous la
 * protection qui suit un coup. Plusieurs plaques ne s'additionnent pas.
 */
export const breatheSpores = (state: GameState): StepResult => {
  const { player } = state;
  if (!isTouchingZone(player.position, state.sporePatches.filter(isBloomed), SPORE_PATCH.radius)) {
    const sporeExposure = exposureAfterTickOutside(player.sporeExposure);

    return { state: { ...state, player: { ...player, sporeExposure } }, events: [] };
  }

  const sporeExposure = { ticksInside: (player.sporeExposure?.ticksInside ?? 0) + 1, ticksOutside: 0 };
  const exposedState = { ...state, player: { ...player, sporeExposure } };

  return fillVitaminsForOneTick(exposedState, sporeVitaminsPerSecond(sporeExposure));
};

const exposureAfterTickOutside = (exposure: SporeExposure | null): SporeExposure | null => {
  if (exposure === null) {
    return null;
  }

  const ticksOutside = exposure.ticksOutside + 1;

  return ticksOutside < SPORE_PATCH.ticksOutBeforeReset ? { ...exposure, ticksOutside } : null;
};

const sporeVitaminsPerSecond = (exposure: SporeExposure): number => {
  const fullSecondsInside = sporeDamageLevelOf(exposure) - 1;

  return SPORE_PATCH.vitaminsPerSecondOnEntering + fullSecondsInside * SPORE_PATCH.vitaminsPerSecondAddedEachSecond;
};
