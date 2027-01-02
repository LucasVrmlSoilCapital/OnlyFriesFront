import { ENEMIES } from "./config";
import { Enemy, StepResult, GameState } from "./state";

/** Vegetables hurt enough lose their leaves: they keep their life and change their look. */
export const shedLeaves = (state: GameState): StepResult => ({
  state: { ...state, enemies: state.enemies.map(shed) },
  events: [],
});

const shed = (enemy: Enemy): Enemy => {
  const { shedding } = ENEMIES[enemy.kind];
  if (!shedding || enemy.health <= 0 || enemy.health > enemy.maxHealth * shedding.atHealthShare) {
    return enemy;
  }

  // A dash already started stops: the next one follows the settings of the new vegetable.
  return { ...enemy, kind: shedding.into, dash: null };
};
