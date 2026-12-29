import { ENEMIES } from "./config";
import { Enemy, StepResult, GameState } from "./state";

/** Les légumes assez blessés perdent leurs feuilles : ils gardent leur vie et changent d'allure. */
export const shedLeaves = (state: GameState): StepResult => ({
  state: { ...state, enemies: state.enemies.map(shed) },
  events: [],
});

const shed = (enemy: Enemy): Enemy => {
  const { shedding } = ENEMIES[enemy.kind];
  if (!shedding || enemy.health <= 0 || enemy.health > enemy.maxHealth * shedding.atHealthShare) {
    return enemy;
  }

  // Une charge commencée s'arrête : la suivante suit les réglages du nouveau légume.
  return { ...enemy, kind: shedding.into, dash: null };
};
