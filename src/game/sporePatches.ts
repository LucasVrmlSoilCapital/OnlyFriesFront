import { ENEMIES, PLAYER, SPORE_PATCH } from "./config";
import { distanceBetween, keepInsideMap } from "./geometry";
import { fillVitaminsInZones, wearOffZones } from "./groundZones";
import { GameState, Player, Point, SporePatch, StepResult } from "./state";
import { tickDown } from "./tickDown";

/** Passée l'alerte, la plaque est éclose : ses spores font monter les vitamines. */
export const isBloomed = ({ ticksLeft }: SporePatch): boolean => ticksLeft <= SPORE_PATCH.bloomTicks;

export const dissipateSporePatches = (state: GameState): StepResult => ({
  state: { ...state, sporePatches: wearOffZones(state.sporePatches) },
  events: [],
});

/** Un champignon prêt, avec la mascotte à portée, sème une plaque là où la mascotte sera à l'éclosion si elle continue ainsi. */
export const sowSporePatches = (state: GameState): StepResult => {
  let { nextId } = state;
  const sporePatches = [...state.sporePatches];
  const { player } = state;
  const patchPosition = positionAtBloom(player);

  const enemies = state.enemies.map((enemy) => {
    const { gun } = ENEMIES[enemy.kind];
    if (gun?.type !== "spores") {
      return enemy;
    }

    const cooldown = tickDown(enemy.gunCooldownTicks);
    if (cooldown > 0 || distanceBetween(enemy.position, player.position) > gun.range) {
      return { ...enemy, gunCooldownTicks: cooldown };
    }

    sporePatches.push({ id: nextId++, position: patchPosition, ticksLeft: SPORE_PATCH.warningTicks + SPORE_PATCH.bloomTicks });

    return { ...enemy, gunCooldownTicks: gun.cooldownTicks };
  });

  return { state: { ...state, nextId, enemies, sporePatches }, events: [] };
};

export const breatheSpores = (state: GameState): StepResult =>
  fillVitaminsInZones(state, state.sporePatches.filter(isBloomed), SPORE_PATCH);

const positionAtBloom = ({ position, lastStep }: Player): Point => {
  const pointAhead = {
    x: position.x + lastStep.x * SPORE_PATCH.warningTicks,
    y: position.y + lastStep.y * SPORE_PATCH.warningTicks,
  };

  return keepInsideMap(pointAhead, PLAYER.radius);
};
