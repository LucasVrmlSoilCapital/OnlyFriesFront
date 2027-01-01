import { playVoice } from "./synth";
import { B4, C5, E5, G3, G4 } from "./tunes/notes";
import { openWebAudio } from "./webAudio";

jest.mock("./synth", () => ({ playSound: jest.fn(), playVoice: jest.fn() }));

/** Un contexte audio faux, dont le test avance l'horloge. */
const installFakeAudioContext = () => {
  const context = {
    currentTime: 0,
    createGain: () => {
      const node = {
        gain: { value: 0 },
        isConnected: true,
        connect: () => {},
        disconnect: () => {
          node.isConnected = false;
        },
      };

      return node;
    },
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

/** L'instant en secondes de la première voix qu'on entend encore : sa sortie n'est pas débranchée. */
const firstSecondStillHeard = () => {
  const starts = jest
    .mocked(playVoice)
    .mock.calls.filter(([, output]) => (output as unknown as { isConnected: boolean }).isConnected)
    .map(([, , , startAt]) => startAt);

  return Number(Math.min(...starts).toFixed(2));
};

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

    audio.chooseTune("laterWaves");
    advanceClock(context, 3);

    // La première mesure de l'air des premières vagues finit à 2,24 s.
    expect(melodyNotesBetween(1.5, 2.6)).toEqual([
      [1.68, B4],
      [2.24, C5],
      [2.49, E5],
    ]);
  });

  test("a boss tune chosen in the middle of a bar starts at once, in place of the tune that plays", () => {
    const context = installFakeAudioContext();
    const audio = openWebAudio();
    audio.startMusic();
    advanceClock(context, 0.48);

    audio.chooseTune("baron");
    advanceClock(context, 0.06);

    expect(firstSecondStillHeard()).toBe(0.54);
  });

  test("the waves' tune chosen during a boss tune waits for the bar line", () => {
    const context = installFakeAudioContext();
    const audio = openWebAudio();
    audio.chooseTune("baron");
    audio.startMusic();

    audio.chooseTune("firstWaves");
    advanceClock(context, 2);

    // La première mesure de l'air du Baron finit à 1,56 s.
    expect(melodyNotesBetween(1.5, 1.7)).toEqual([[1.56, G4]]);
  });

  test("the music starts with the tune chosen before it", () => {
    installFakeAudioContext();
    const audio = openWebAudio();
    audio.chooseTune("baron");

    audio.startMusic();

    expect(melodyNotesBetween(0, 0.3)).toEqual([[0, G3]]);
  });
});
