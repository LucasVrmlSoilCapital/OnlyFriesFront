import { ENEMIES, SPORE_PATCH } from "./config";
import { distanceBetween } from "./geometry";
import { GameState, StepResult } from "./state";
import { tickDown } from "./tickDown";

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
