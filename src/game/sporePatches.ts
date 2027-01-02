import { ENEMIES, SPORE_PATCH, TICKS_PER_SECOND } from "./config";
import { fillVitaminsForOneTick, isTouchingZone, wearOffZones } from "./groundZones";
import { positionAfter } from "./player";
import { GameState, SporeExposure, SporePatch, StepResult } from "./state";
import { tickDown } from "./tickDown";

/** Once the warning is over, the patch has hatched: its spores raise the vitamins. */
export const isBloomed = ({ ticksLeft }: SporePatch): boolean => ticksLeft <= SPORE_PATCH.bloomTicks;

/** Zero outside the spores, one on entering, then one more for each second spent inside. */
export const sporeDamageLevelOf = (exposure: SporeExposure | null): number => {
  if (exposure === null || exposure.ticksOutside > 0) {
    return 0;
  }

  // The first second in the spores goes from the first to the sixtieth tick.
  return 1 + Math.floor((exposure.ticksInside - 1) / TICKS_PER_SECOND);
};

export const dissipateSporePatches = (state: GameState): StepResult => ({
  state: { ...state, sporePatches: wearOffZones(state.sporePatches) },
  events: [],
});

/**
 * A ready mushroom sows, from any distance, a patch where the mascot will be at hatching if she carries on this way.
 */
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
 * In a hatched patch, the vitamins rise, faster the more time the mascot has spent there, even under the protection
 * that follows a hit. Several patches do not stack.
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
