import { WAVES } from "./config";
import { BossKind } from "./state";

/** Les boss d'une vague de boss. */
export const bossesOfWave = (wave: number): BossKind[] => {
  const { turns, everyWaves } = WAVES.boss;

  return turns[(wave / everyWaves - 1) % turns.length];
};
