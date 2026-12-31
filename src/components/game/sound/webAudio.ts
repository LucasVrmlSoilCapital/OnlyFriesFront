import { GameAudio, TuneName } from "./gameAudio";
import { startMusicLoop } from "./music";
import { playSound } from "./synth";

// Un navigateur sans Web Audio joue en silence.
const SILENT_AUDIO: GameAudio = { play: () => {}, startMusic: () => {}, stopMusic: () => {}, chooseTune: () => {}, close: () => {} };

export const openWebAudio = (): GameAudio => {
  if (window.AudioContext === undefined) {
    return SILENT_AUDIO;
  }

  const context = new AudioContext();
  let stopLoop = () => {};
  let chosenTune: TuneName = "firstWaves";

  return {
    play: (name) => playSound(context, name),
    startMusic: () => {
      context.resume();
      stopLoop = startMusicLoop(context, () => chosenTune);
    },
    stopMusic: () => stopLoop(),
    chooseTune: (tune) => {
      chosenTune = tune;
    },
    close: () => {
      stopLoop();
      context.close();
    },
  };
};
