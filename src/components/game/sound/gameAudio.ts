export type SoundName = "shot" | "forkThrow" | "enemyHit" | "playerHit" | "explosion" | "pickup" | "wave" | "gameOver" | "train" | "sprint" | "onionCloudRelease" | "onionCloudCatch" | "pop" | "floretThrow" | "fireTrail" | "fireBalls";

export type TuneName = "firstWaves" | "laterWaves" | "sproutKing" | "baron" | "bothBosses";

/** De quoi faire du bruit : le navigateur, ou un faux dans les tests. */
export interface GameAudio {
  play: (name: SoundName) => void;
  startMusic: () => void;
  stopMusic: () => void;
  /** La musique qui joue passe à cet air sur sa prochaine barre de mesure, ou aussitôt pour l'air d'un boss. */
  chooseTune: (tune: TuneName) => void;
  close: () => void;
}
