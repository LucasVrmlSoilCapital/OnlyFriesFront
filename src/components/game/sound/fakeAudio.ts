import { GameAudio, SoundName } from "./gameAudio";

export interface FakeAudio {
  open: () => GameAudio;
  played: SoundName[];
  state: { isOpen: boolean; isMusicPlaying: boolean };
}

/** Un son faux qui note ce qu'on lui demande, pour les tests. */
export const createFakeAudio = (): FakeAudio => {
  const played: SoundName[] = [];
  const state = { isOpen: false, isMusicPlaying: false };
  const audio: GameAudio = {
    play: (name) => played.push(name),
    startMusic: () => {
      state.isMusicPlaying = true;
    },
    stopMusic: () => {
      state.isMusicPlaying = false;
    },
    close: () => {
      state.isOpen = false;
    },
  };
  const open = () => {
    state.isOpen = true;
    return audio;
  };

  return { open, played, state };
};
