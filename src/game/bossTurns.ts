import { WAVES } from "./config";
import { BossKind, EnemyKind } from "./state";

/** Les boss d'une vague de boss. */
export const bossesOfWave = (wave: number): BossKind[] => {
  const { turns, everyWaves } = WAVES.boss;

  return turns[(wave / everyWaves - 1) % turns.length];
};

/** Vrai jusqu'à la première venue de ce boss comprise. */
export const isUpToFirstVisit = (kind: EnemyKind, wave: number): boolean => wave <= firstVisitWaveOf(kind);

/** Vrai pour les vagues qui suivent le premier passage de tous les tours. */
export const isAfterFirstRound = (wave: number): boolean => wave > WAVES.boss.turns.length * WAVES.boss.everyWaves;

const firstVisitWaveOf = (kind: EnemyKind): number => {
  const { turns, everyWaves } = WAVES.boss;
  const firstTurn = turns.findIndex((bosses) => bosses.some((boss) => boss === kind));

  return (firstTurn + 1) * everyWaves;
};
