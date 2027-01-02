import { SceneEvent } from "../scene";
import { GameAudio } from "./gameAudio";
import { soundsFor } from "./soundsFor";
import { tuneOfWave } from "./tuneOfWave";

const IS_MUTED_KEY = "onlyfries.game.isMuted";

export interface GameSound {
  /** Opens the audio in advance: opening it on the Play click would freeze the start of the game. */
  prepare: () => void;
  /** To call from a click: otherwise the browser does not play audio. */
  startGame: () => void;
  setPaused: (isPaused: boolean) => void;
  playEvents: (events: SceneEvent[]) => void;
  isMuted: () => boolean;
  setMuted: (isMuted: boolean) => void;
  close: () => void;
}

/** The sounds and music of a game window. The choice to mute is kept in this browser. */
export const createGameSound = (openAudio: () => GameAudio): GameSound => {
  let audio: GameAudio | null = null;
  let isMuted = localStorage.getItem(IS_MUTED_KEY) === "true";
  let isInGame = false;
  let isPaused = false;
  let isMusicPlaying = false;

  // The music plays during a game, except when paused or muted.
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
      // The tune follows the waves even when muted: it is the right one when the sound comes back.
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
