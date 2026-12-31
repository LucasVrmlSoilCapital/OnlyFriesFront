import { playVoice } from "./synth";
import { B4, D5, G5 } from "./tunes/notes";
import { openWebAudio } from "./webAudio";

jest.mock("./synth", () => ({ playSound: jest.fn(), playVoice: jest.fn() }));

/** Un contexte audio faux, dont le test avance l'horloge. */
const installFakeAudioContext = () => {
  const context = {
    currentTime: 0,
    createGain: () => ({ gain: { value: 0 }, connect: () => {}, disconnect: () => {} }),
    resume: () => {},
    close: () => {},
  };
  window.AudioContext = jest.fn(() => context) as unknown as typeof AudioContext;

  return context;
};

const CLOCK_STEP_MS = 60;

const advanceClock = (context: { currentTime: number }, seconds: number) => {
  const end = context.currentTime + seconds;
  while (context.currentTime < end) {
    context.currentTime += CLOCK_STEP_MS / 1000;
    jest.advanceTimersByTime(CLOCK_STEP_MS);
  }
};

/** Les notes de la mélodie, la seule voix carrée : leur instant en secondes et leur hauteur en hertz. */
const melodyNotesBetween = (fromSeconds: number, toSeconds: number) =>
  jest
    .mocked(playVoice)
    .mock.calls.map(([, , voice, startAt]) => ({ wave: voice.wave, at: Number(startAt.toFixed(2)), hertz: voice.startHertz }))
    .filter(({ wave, at }) => wave === "square" && at >= fromSeconds && at < toSeconds)
    .map(({ at, hertz }) => [at, hertz]);

describe("the music in the browser", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(playVoice).mockReset();
  });

  afterEach(() => jest.useRealTimers());

  test("a tune chosen while the music plays takes over on the next bar line, with no gap", () => {
    const context = installFakeAudioContext();
    const audio = openWebAudio();
    audio.startMusic();

    audio.chooseTune("baron");
    advanceClock(context, 3);

    // La première mesure de l'air des premières vagues finit à 2,24 s.
    expect(melodyNotesBetween(1.5, 2.8)).toEqual([
      [1.68, B4],
      [2.24, D5],
      [2.76, G5],
    ]);
  });

  test("the music starts with the tune chosen before it", () => {
    installFakeAudioContext();
    const audio = openWebAudio();
    audio.chooseTune("baron");

    audio.startMusic();

    expect(melodyNotesBetween(0, 0.3)).toEqual([[0, D5]]);
  });
});
