export type SoundName = "shot" | "forkThrow" | "enemyHit" | "playerHit" | "explosion" | "pickup" | "wave" | "gameOver" | "train" | "sprint" | "onionCloudRelease" | "onionCloudCatch" | "pop" | "floretThrow" | "fireTrail" | "fireBalls";

export type TuneName = "firstWaves" | "laterWaves" | "sproutKing" | "baron" | "bothBosses";

/** What makes noise: the browser, or a fake in the tests. */
export interface GameAudio {
  play: (name: SoundName) => void;
  startMusic: () => void;
  stopMusic: () => void;
  /** The playing music switches to this tune at its next bar, or at once for a boss tune. */
  chooseTune: (tune: TuneName) => void;
  close: () => void;
}
