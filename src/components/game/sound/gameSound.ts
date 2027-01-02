import { SceneEvent } from "../scene";
import { GameAudio } from "./gameAudio";
import { soundsFor } from "./soundsFor";
import { tuneOfWave } from "./tuneOfWave";

const IS_MUTED_KEY = "onlyfries.game.isMuted";

export interface GameSound {
  /** Ouvre l'audio d'avance : l'ouvrir au clic sur Jouer figerait le début de la partie. */
  prepare: () => void;
  /** À appeler depuis un clic : le navigateur ne fait pas jouer l'audio autrement. */
  startGame: () => void;
  setPaused: (isPaused: boolean) => void;
  playEvents: (events: SceneEvent[]) => void;
  isMuted: () => boolean;
  setMuted: (isMuted: boolean) => void;
  close: () => void;
}

/** Les sons et la musique d'une fenêtre de jeu. Le choix de couper le son est gardé dans ce navigateur. */
export const createGameSound = (openAudio: () => GameAudio): GameSound => {
  let audio: GameAudio | null = null;
  let isMuted = localStorage.getItem(IS_MUTED_KEY) === "true";
  let isInGame = false;
  let isPaused = false;
  let isMusicPlaying = false;

  // La musique joue pendant une partie, sauf en pause ou le son coupé.
  const syncMusic = () => {
    const shouldPlay = isInGame && !isPaused && !isMuted;
    if (shouldPlay === isMusicPlaying) {
      return;
    }

    isMusicPlaying = shouldPlay;
    if (shouldPlay) {
      audio?.startMusic();
    } else {
      audio?.stopMusic();
    }
  };

  const openedAudio = (): GameAudio => {
    audio ??= openAudio();

    return audio;
  };

  return {
    prepare: () => {
      openedAudio();
    },
    startGame: () => {
      const gameAudio = openedAudio();
      isInGame = true;
      isPaused = false;
      gameAudio.chooseTune(tuneOfWave(1));
      syncMusic();
    },
    setPaused: (value) => {
      isPaused = value;
      syncMusic();
    },
    playEvents: (events) => {
      // L'air suit les vagues même le son coupé : il est le bon quand le son revient.
      events.forEach((event) => {
        if (event.type === "waveStart") {
          audio?.chooseTune(tuneOfWave(event.wave));
        }
      });
      if (!isMuted) {
        soundsFor(events).forEach((name) => audio?.play(name));
      }
      if (events.some((event) => event.type === "gameOver")) {
        isInGame = false;
        syncMusic();
      }
    },
    isMuted: () => isMuted,
    setMuted: (value) => {
      isMuted = value;
      localStorage.setItem(IS_MUTED_KEY, String(value));
      syncMusic();
    },
    close: () => {
      isInGame = false;
      syncMusic();
      audio?.close();
      audio = null;
    },
  };
};
