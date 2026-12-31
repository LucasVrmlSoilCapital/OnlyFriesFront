import { TUNES } from "./index";
import { REST } from "./notes";
import { CHORDS, Tune } from "./tune";

const NOTE_NAMES_FROM_A = ["A", "A#", "B", "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#"];
const C_MAJOR = ["C", "D", "E", "F", "G", "A", "B"];
const G_MAJOR = ["G", "A", "B", "C", "D", "E", "F#"];
// Les gammes mineures avec leur septième haussée en plus, pour l'accord de dominante.
const D_MINOR = ["D", "E", "F", "G", "A", "A#", "C", "C#"];
const G_MINOR = ["G", "A", "A#", "C", "D", "D#", "F", "F#"];

const noteNameOf = (hertz: number) => {
  const semitonesFromA = Math.round(12 * Math.log2(hertz / 440));

  return NOTE_NAMES_FROM_A[((semitonesFromA % 12) + 12) % 12];
};

const notesOutside = (key: string[], bars: Tune["bars"]) => {
  const pitches = bars.flatMap(({ chord, melody }) => {
    const { root, fifth, octave, chord: chordPitches } = CHORDS[chord];

    return [...melody.filter((pitch) => pitch !== REST), root, fifth, octave, ...chordPitches];
  });

  return pitches.map(noteNameOf).filter((name) => !key.includes(name));
};

const barLengths = ({ bars }: Tune) => Array.from(new Set(bars.map(({ melody }) => melody.length)));

const loopSeconds = ({ bars, stepSeconds }: Tune) => bars.reduce((steps, { melody }) => steps + melody.length, 0) * stepSeconds;

const stepsWithBassOf = ({ accompaniment }: Tune) => Object.keys(accompaniment.bass).map(Number);

describe("the tunes", () => {
  test("the tune of the first waves is in G major", () => {
    expect(notesOutside(G_MAJOR, TUNES.firstWaves.bars)).toEqual([]);
  });

  test("the tune of the later waves is in C major", () => {
    expect(notesOutside(C_MAJOR, TUNES.laterWaves.bars)).toEqual([]);
  });

  test("the Sprout King's tune is in D minor", () => {
    expect(notesOutside(D_MINOR, TUNES.sproutKing.bars)).toEqual([]);
  });

  test("the Baron's tune is in G minor", () => {
    expect(notesOutside(G_MINOR, TUNES.baron.bars)).toEqual([]);
  });

  test("the tune of both bosses is in D minor around the Baron's phrase", () => {
    const barsAroundPhrase = [...TUNES.bothBosses.bars.slice(0, 8), ...TUNES.bothBosses.bars.slice(12)];

    expect(notesOutside(D_MINOR, barsAroundPhrase)).toEqual([]);
  });

  test("the tune of both bosses takes up the Sprout King's fanfare", () => {
    expect(TUNES.bothBosses.bars.slice(4, 6)).toEqual(TUNES.sproutKing.bars.slice(0, 2));
  });

  test("the tune of both bosses takes up the Baron's first phrase", () => {
    expect(TUNES.bothBosses.bars.slice(8, 12)).toEqual(TUNES.baron.bars.slice(0, 4));
  });

  test("the Baron's tune is a dance in three beats", () => {
    expect(barLengths(TUNES.baron)).toEqual([12]);
  });

  test("the wave tunes and the Sprout King's march have four beats in every bar", () => {
    const lengths = [TUNES.firstWaves, TUNES.laterWaves, TUNES.sproutKing].map(barLengths);

    expect(lengths).toEqual([[16], [16], [16]]);
  });

  test("the tune of both bosses has bars of three and four beats", () => {
    expect(barLengths(TUNES.bothBosses)).toEqual([16, 12]);
  });

  test("no bar of any tune is without melody", () => {
    const silentBars = Object.values(TUNES).flatMap(({ bars }) => bars.filter(({ melody }) => melody.every((pitch) => pitch === REST)));

    expect(silentBars).toEqual([]);
  });

  test("every tune loops after 20 to 40 seconds", () => {
    const durations = Object.values(TUNES).map(loopSeconds);

    expect(durations.filter((seconds) => seconds < 20 || seconds > 40)).toEqual([]);
  });

  test("the bass of every boss tune drives on every half beat", () => {
    const halfBeats = [0, 2, 4, 6, 8, 10, 12, 14];

    expect(stepsWithBassOf(TUNES.sproutKing)).toEqual(halfBeats);
    expect(stepsWithBassOf(TUNES.bothBosses)).toEqual(halfBeats);
    expect(stepsWithBassOf(TUNES.baron)).toEqual(halfBeats.slice(0, 6));
  });
});
