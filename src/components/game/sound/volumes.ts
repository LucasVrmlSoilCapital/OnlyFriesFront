import { SoundName } from "./gameAudio";

/** Le volume de chaque son, de 0 à 1 : à régler à l'oreille. */
export const SOUND_VOLUMES: Record<SoundName, number> = {
  shot: 0.08,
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
  fireBlast: 0.2,
  fireBalls: 0.18,
};

/** La musique reste sous les sons. */
export const MUSIC_VOLUME = 0.05;
