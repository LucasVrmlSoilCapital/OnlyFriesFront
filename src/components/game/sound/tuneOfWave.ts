import { BossKind, bossesOfWave, isBossWave } from "../../../game";
import { TuneName } from "./gameAudio";

const FIRST_LATER_WAVE = 10;

const BOSS_TUNES: Record<BossKind, TuneName> = { sprout: "sproutKing", endive: "baron", endiveHeart: "baron" };

export const tuneOfWave = (wave: number): TuneName => {
  if (!isBossWave(wave)) {
    return wave < FIRST_LATER_WAVE ? "firstWaves" : "laterWaves";
  }

  const bosses = bossesOfWave(wave);

  return bosses.length > 1 ? "bothBosses" : BOSS_TUNES[bosses[0]];
};
