import { WAVES } from "./config";
import { BossKind } from "./state";

export const isBossWave = (wave: number): boolean => wave % WAVES.boss.everyWaves === 0;

/** The bosses of a boss wave. */
export const bossesOfWave = (wave: number): BossKind[] => {
  const { turns, everyWaves } = WAVES.boss;

  return turns[(wave / everyWaves - 1) % turns.length];
};

/** True for the waves where several bosses come at once. */
export const isDuoWave = (wave: number): boolean => wave > 0 && isBossWave(wave) && bossesOfWave(wave).length > 1;

/**
 * The number of passes of all turns finished before this wave: for a boss alone at this wave, the number of times it
 * has already come alone.
 */
export const roundsBeforeWave = (wave: number): number => {
  const wavesPerRound = WAVES.boss.turns.length * WAVES.boss.everyWaves;

  return Math.floor(Math.max(0, wave - 1) / wavesPerRound);
};
