import { GameAudio, SoundName, TuneName } from "./gameAudio";

export interface FakeAudio {
  open: () => GameAudio;
  played: SoundName[];
  state: { isOpen: boolean; isMusicPlaying: boolean; chosenTune: TuneName | null };
}

/** A fake sound that records what it is asked, for the tests. */
export const createFakeAudio = (): FakeAudio => {
  const played: SoundName[] = [];
  const state: FakeAudio["state"] = { isOpen: false, isMusicPlaying: false, chosenTune: null };
  const audio: GameAudio = {
    play: (name) => played.push(name),
    startMusic: () => {
      state.isMusicPlaying = true;
    },
    stopMusic: () => {
      state.isMusicPlaying = false;
    },
    chooseTune: (tune) => {
      state.chosenTune = tune;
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
