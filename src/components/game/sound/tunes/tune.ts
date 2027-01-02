/** The bass (root, fifth) and the two notes of each chord, in hertz. */
export const CHORDS = {
  G: { root: 98, fifth: 147, chord: [247, 294] },
  C: { root: 131, fifth: 98, chord: [262, 330] },
  D: { root: 147, fifth: 110, chord: [294, 370] },
  Em: { root: 82, fifth: 123, chord: [247, 330] },
  F: { root: 87, fifth: 131, chord: [220, 262] },
  Am: { root: 110, fifth: 165, chord: [262, 330] },
  Bb: { root: 117, fifth: 87, chord: [233, 294] },
  Dm: { root: 147, fifth: 110, chord: [294, 349] },
  Gm: { root: 98, fifth: 147, chord: [233, 294] },
  A: { root: 110, fifth: 165, chord: [277, 330] },
  Cm: { root: 131, fifth: 98, chord: [262, 311] },
  Eb: { root: 156, fifth: 117, chord: [311, 392] },
};

/** A bar: its chord and one melody slot per step. A step is a sixteenth note, four make a beat. */
export interface Bar {
  chord: keyof typeof CHORDS;
  melody: number[];
  /** Replaces the tune's arrangement for this bar. */
  arrangement?: Arrangement;
}

/** An instrument: its waveform, its pitch relative to the written note and its share of the music volume. */
export interface Instrument {
  wave: OscillatorType;
  pitchRatio: number;
  level: number;
}

/** How a bar is played: the bass, the chord and the drum, step by step, and the melody instruments. */
export interface Arrangement {
  /** The bass note of each step where the bass plays. */
  bass: Partial<Record<number, "root" | "fifth">>;
  bassInstrument: Instrument;
  bassDurationInSteps: number;
  stepsWithChord: number[];
  chordDurationInSteps: number;
  stepsWithDrum: number[];
  melodyInstruments: Instrument[];
  melodyDurationInSteps: number;
}

export interface Tune {
  stepSeconds: number;
  arrangement: Arrangement;
  bars: Bar[];
  /** Once chosen, the tune replaces the playing one at once, without waiting for the bar line. */
  startsAtOnce?: true;
}
