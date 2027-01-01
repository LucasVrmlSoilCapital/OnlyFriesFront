import { TuneName } from "./gameAudio";
import { playVoice } from "./synth";
import { B4, C5, E5, G3, G4 } from "./tunes/notes";
import { openWebAudio } from "./webAudio";

vi.mock("./synth", () => ({ playSound: vi.fn(), playVoice: vi.fn() }));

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
  // « function » et non une flèche : le code appelle new AudioContext().
  window.AudioContext = vi.fn(function () {
    return context;
  }) as unknown as typeof AudioContext;

  return context;
};

const CLOCK_STEP_MS = 60;

const advanceClock = (context: { currentTime: number }, seconds: number) => {
  const end = context.currentTime + seconds;
  while (context.currentTime < end) {
    context.currentTime += CLOCK_STEP_MS / 1000;
    vi.advanceTimersByTime(CLOCK_STEP_MS);
  }
};

/** Les notes de la mélodie, la seule voix carrée : leur instant en secondes et leur hauteur en hertz. */
const melodyNotesBetween = (fromSeconds: number, toSeconds: number) =>
  vi
    .mocked(playVoice)
    .mock.calls.map(([, , voice, startAt]) => ({ wave: voice.wave, at: Number(startAt.toFixed(2)), hertz: voice.startHertz }))
    .filter(({ wave, at }) => wave === "square" && at >= fromSeconds && at < toSeconds)
    .map(({ at, hertz }) => [at, hertz]);

/** L'instant en secondes de la première voix qu'on entend encore : sa sortie n'est pas débranchée. */
const firstHeardVoiceStart = () => {
  const starts = vi
    .mocked(playVoice)
    .mock.calls.filter(([, output]) => (output as unknown as { isConnected: boolean }).isConnected)
    .map(([, , , startAt]) => startAt);

  return Number(Math.min(...starts).toFixed(2));
};

/** Les voix jouées par un air pendant ses premières secondes. */
const voicesOfTune = (tune: TuneName, seconds: number) => {
  vi.mocked(playVoice).mockReset();
  const context = installFakeAudioContext();
  const audio = openWebAudio();
  audio.chooseTune(tune);
  audio.startMusic();
  advanceClock(context, seconds);
  audio.stopMusic();

  return vi.mocked(playVoice).mock.calls.map(([, , voice]) => voice);
};

/** Les voix qu'un air lance à un instant donné, le tambour mis à part : forme d'onde, hauteur en hertz et niveau. */
const notesStartingAt = (tune: TuneName, atSeconds: number) => {
  voicesOfTune(tune, atSeconds + 0.1);

  return vi
    .mocked(playVoice)
    .mock.calls.filter(([, , voice, startAt]) => voice.wave !== "noise" && Number(startAt.toFixed(2)) === atSeconds)
    .map(([, , { wave, startHertz, level }]) => ({ wave, startHertz, level }));
};

const drumBeatCountOf = (tune: TuneName) => voicesOfTune(tune, 20).filter(({ wave }) => wave === "noise").length;

describe("the music in the browser", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(playVoice).mockReset();
  });

  afterEach(() => vi.useRealTimers());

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

    expect(firstHeardVoiceStart()).toBe(0.54);
  });

  test("a wave tune chosen during a boss tune waits for the bar line", () => {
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

  test("a drum beats under every boss tune and under no wave tune", () => {
    const drumBeatCounts = (["sproutKing", "baron", "bothBosses"] as const).map(drumBeatCountOf);

    drumBeatCounts.forEach((count) => expect(count).toBeGreaterThan(0));
    expect([drumBeatCountOf("firstWaves"), drumBeatCountOf("laterWaves")]).toEqual([0, 0]);
  });

  test("the tune of both bosses plays the most voices in the same time", () => {
    const [kingVoiceCount, baronVoiceCount, bothVoiceCount] = (["sproutKing", "baron", "bothBosses"] as const).map((tune) => voicesOfTune(tune, 20).length);

    expect(bothVoiceCount).toBeGreaterThan(Math.max(kingVoiceCount, baronVoiceCount));
  });

  test("a boss tune opens with a loud melody doubled an octave below, over a low bass and no chord", () => {
    const openingNotes = notesStartingAt("baron", 0);

    expect(openingNotes).toEqual([
      { wave: "sawtooth", startHertz: 49, level: 0.6 },
      { wave: "square", startHertz: G3, level: 0.7 },
      { wave: "sawtooth", startHertz: G3 / 2, level: 0.8 },
    ]);
  });

  test("the bass of a boss theme sounds an octave below the chord's root", () => {
    // Le thème du Baron commence à 3,12 s, sur un accord de sol mineur dont la tonique est à 98 Hz.
    const firstThemeNotes = notesStartingAt("baron", 3.12);

    expect(firstThemeNotes).toContainEqual({ wave: "sawtooth", startHertz: 49, level: 0.6 });
  });
});
