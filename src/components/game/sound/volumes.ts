import { SoundName } from "./gameAudio";

/** The volume of each sound, from 0 to 1: to tune by ear. */
export const SOUND_VOLUMES: Record<SoundName, number> = {
  shot: 0.08,
  forkThrow: 0.09,
  enemyHit: 0.1,
  playerHit: 0.22,
  explosion: 0.22,
  pickup: 0.16,
  wave: 0.14,
  gameOver: 0.22,
  train: 0.12,
  sprint: 0.14,
  onionCloudRelease: 0.14,
  onionCloudCatch: 0.18,
  pop: 0.14,
  floretThrow: 0.13,
  fireTrail: 0.14,
  fireBalls: 0.18,
};

/** The music stays under the sounds. */
export const MUSIC_VOLUME = 0.05;
