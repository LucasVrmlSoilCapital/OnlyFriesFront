import { GameAudio, TuneName } from "./gameAudio";
import { startMusicLoop } from "./music";
import { playSound } from "./synth";

// A browser without Web Audio plays in silence.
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
