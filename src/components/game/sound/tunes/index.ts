import { TuneName } from "../gameAudio";
import { BARON_TUNE } from "./baron";
import { BOTH_BOSSES_TUNE } from "./bothBosses";
import { FIRST_WAVES_TUNE } from "./firstWaves";
import { LATER_WAVES_TUNE } from "./laterWaves";
import { SPROUT_KING_TUNE } from "./sproutKing";
import { Tune } from "./tune";

export const TUNES: Record<TuneName, Tune> = {
  firstWaves: FIRST_WAVES_TUNE,
  laterWaves: LATER_WAVES_TUNE,
  sproutKing: SPROUT_KING_TUNE,
  baron: BARON_TUNE,
  bothBosses: BOTH_BOSSES_TUNE,
};
