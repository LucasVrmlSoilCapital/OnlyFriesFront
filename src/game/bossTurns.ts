import { WAVES } from "./config";
import { BossKind } from "./state";

/** Les boss d'une vague de boss. */
export const bossesOfWave = (wave: number): BossKind[] => {
  const { turns, everyWaves } = WAVES.boss;

  return turns[(wave / everyWaves - 1) % turns.length];
};

/** Vrai jusqu'à la première vague de boss comprise. */
export const isUpToFirstBossWave = (wave: number): boolean => wave <= WAVES.boss.everyWaves;

/** Vrai pour les vagues qui suivent le premier passage de tous les tours. */
export const isAfterFirstRound = (wave: number): boolean => wave > WAVES.boss.turns.length * WAVES.boss.everyWaves;
