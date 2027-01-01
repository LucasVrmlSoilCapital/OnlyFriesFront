import { BARON_THEME } from "./baron";
import { TUNES } from "./index";
import { REST } from "./notes";
import { SPROUT_KING_THEME } from "./sproutKing";
import { Arrangement, CHORDS, Tune } from "./tune";

const NOTE_NAMES_FROM_A = ["A", "A#", "B", "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#"];
const C_MAJOR = ["C", "D", "E", "F", "G", "A", "B"];
const G_MAJOR = ["G", "A", "B", "C", "D", "E", "F#"];
// Les gammes mineures avec leurs notes tendues en plus : la septième haussée, la seconde abaissée et le triton.
const D_MINOR = ["D", "E", "F", "G", "A", "A#", "C", "C#", "D#", "G#"];
const G_MINOR = ["G", "A", "A#", "C", "D", "D#", "F", "F#", "G#", "C#"];

const noteNameOf = (hertz: number) => {
  const semitonesFromA = Math.round(12 * Math.log2(hertz / 440));

  return NOTE_NAMES_FROM_A[((semitonesFromA % 12) + 12) % 12];
};

const notesOutside = (key: string[], bars: Tune["bars"]) => {
  const pitches = bars.flatMap(({ chord, melody }) => {
    const { root, fifth, chord: chordPitches } = CHORDS[chord];

    return [...melody.filter((pitch) => pitch !== REST), root, fifth, ...chordPitches];
  });

  return pitches.map(noteNameOf).filter((name) => !key.includes(name));
};

const barLengths = ({ bars }: Tune) => Array.from(new Set(bars.map(({ melody }) => melody.length)));

const loopSeconds = ({ bars, stepSeconds }: Tune) => bars.reduce((steps, { melody }) => steps + melody.length, 0) * stepSeconds;

const semitonesBetween = (fromHertz: number, toHertz: number) => Math.abs(Math.round(12 * Math.log2(toHertz / fromHertz)));

/** L'alarme d'un air : ses premières mesures, celles qui ont leur propre arrangement. */
const alarmOf = ({ bars }: Tune) => bars.filter(({ arrangement }) => arrangement !== undefined);

/** Le thème d'un air : ses mesures sans arrangement propre. */
const themeOf = ({ bars }: Tune) => bars.filter(({ arrangement }) => arrangement === undefined);

const noteNamesOf = (bars: Tune["bars"]) => notesOf(bars).map(noteNameOf);

/** La hauteur en hertz de chaque note de basse d'un air. */
const bassPitchesOf = (tune: Tune) =>
  tune.bars.flatMap((bar) => {
    const { bass, bassInstrument } = bar.arrangement ?? tune.arrangement;

    return Object.entries(bass)
      .filter(([step]) => Number(step) < bar.melody.length)
      .map(([, note]) => CHORDS[bar.chord][note!] * bassInstrument.pitchRatio);
  });

const notesOf = (bars: Tune["bars"]) => bars.flatMap(({ melody }) => melody.filter((pitch) => pitch !== REST));

const intervalsOf = (pitches: number[]) => pitches.slice(1).map((pitch, index) => semitonesBetween(pitches[index], pitch));

const loudestMelodyLevel = (arrangement: Arrangement) => Math.max(...arrangement.melodyInstruments.map(({ level }) => level));

const BOSS_TUNES = [TUNES.sproutKing, TUNES.baron, TUNES.bothBosses];

const stepsWithBassOf = ({ arrangement }: Tune) => Object.keys(arrangement.bass).map(Number);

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
    const theme = themeOf(TUNES.bothBosses);
    const barsAroundPhrase = [...theme.slice(0, 8), ...theme.slice(12)];

    expect(notesOutside(D_MINOR, barsAroundPhrase)).toEqual([]);
  });

  test("the tune of both bosses takes up the Sprout King's fanfare", () => {
    expect(themeOf(TUNES.bothBosses).slice(4, 6)).toEqual(SPROUT_KING_THEME.slice(0, 2));
  });

  test("the tune of both bosses takes up the Baron's first phrase", () => {
    expect(themeOf(TUNES.bothBosses).slice(8, 12)).toEqual(BARON_THEME.slice(0, 4));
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

  test("every boss tune opens with its alarm", () => {
    const opensWithAlarm = BOSS_TUNES.map(({ bars }) => bars[0].arrangement !== undefined);

    expect(opensWithAlarm).toEqual([true, true, true]);
  });

  test("every alarm stays under the lowest note of the wave tunes", () => {
    const lowestWaveNote = Math.min(...notesOf([...TUNES.firstWaves.bars, ...TUNES.laterWaves.bars]));

    const highestAlarmNotes = BOSS_TUNES.map((tune) => Math.max(...notesOf(alarmOf(tune))));

    expect(highestAlarmNotes.filter((pitch) => pitch >= lowestWaveNote)).toEqual([]);
  });

  test("every alarm moves by a semitone and by a tritone", () => {
    const intervals = BOSS_TUNES.map((tune) => intervalsOf(notesOf(alarmOf(tune))));

    intervals.forEach((alarmIntervals) => expect(alarmIntervals).toEqual(expect.arrayContaining([1, 6])));
  });

  test("every alarm plays its melody louder than the theme that follows", () => {
    const isLouder = BOSS_TUNES.map((tune) => loudestMelodyLevel(tune.bars[0].arrangement!) > loudestMelodyLevel(tune.arrangement));

    expect(isLouder).toEqual([true, true, true]);
  });

  test("the alarm of both bosses lasts the longest", () => {
    const alarmSeconds = (tune: Tune) => loopSeconds({ ...tune, bars: alarmOf(tune) });

    const kingSeconds = alarmSeconds(TUNES.sproutKing);
    const baronSeconds = alarmSeconds(TUNES.baron);
    const bothSeconds = alarmSeconds(TUNES.bothBosses);

    expect(bothSeconds).toBeGreaterThan(Math.max(kingSeconds, baronSeconds));
  });

  test("the Sprout King's theme uses the lowered second, the raised seventh and the tritone of D minor", () => {
    expect(noteNamesOf(themeOf(TUNES.sproutKing))).toEqual(expect.arrayContaining(["D#", "C#", "G#"]));
  });

  test("the Baron's theme uses the lowered second, the raised seventh and the tritone of G minor", () => {
    expect(noteNamesOf(themeOf(TUNES.baron))).toEqual(expect.arrayContaining(["G#", "F#", "C#"]));
  });

  test("the theme of both bosses uses the lowered second, the raised seventh and the tritone of D minor", () => {
    expect(noteNamesOf(themeOf(TUNES.bothBosses))).toEqual(expect.arrayContaining(["D#", "C#", "G#"]));
  });

  test("the bass of the boss tunes stays under 100 Hz, while the bass of each wave tune goes above it", () => {
    const highestBossPitch = Math.max(...BOSS_TUNES.flatMap(bassPitchesOf));
    const highestWavePitches = [TUNES.firstWaves, TUNES.laterWaves].map((tune) => Math.max(...bassPitchesOf(tune)));

    expect(highestBossPitch).toBeLessThan(100);
    highestWavePitches.forEach((pitch) => expect(pitch).toBeGreaterThan(100));
  });

  test("the tune of both bosses is the fastest of the boss tunes", () => {
    const kingStepSeconds = TUNES.sproutKing.stepSeconds;
    const baronStepSeconds = TUNES.baron.stepSeconds;
    const bothStepSeconds = TUNES.bothBosses.stepSeconds;

    expect(bothStepSeconds).toBeLessThan(Math.min(kingStepSeconds, baronStepSeconds));
  });
});
