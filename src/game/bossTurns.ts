import { WAVES } from "./config";
import { BossKind } from "./state";

export const isBossWave = (wave: number): boolean => wave % WAVES.boss.everyWaves === 0;

/** Les boss d'une vague de boss. */
export const bossesOfWave = (wave: number): BossKind[] => {
  const { turns, everyWaves } = WAVES.boss;

  return turns[(wave / everyWaves - 1) % turns.length];
};

/** Vrai pour les vagues où les boss viennent à plusieurs. */
export const isDuoWave = (wave: number): boolean => wave > 0 && isBossWave(wave) && bossesOfWave(wave).length > 1;

/** Le nombre de passages de tous les tours finis avant cette vague : pour un boss seul à cette vague, le nombre de fois où il est déjà venu seul. */
export const roundsBeforeWave = (wave: number): number => {
  const wavesPerRound = WAVES.boss.turns.length * WAVES.boss.everyWaves;

  return Math.floor(Math.max(0, wave - 1) / wavesPerRound);
};
