/** La basse (tonique, quinte, octave) et les deux notes de chaque accord, en hertz. */
export const CHORDS = {
  G: { root: 98, fifth: 147, octave: 196, chord: [247, 294] },
  C: { root: 131, fifth: 98, octave: 262, chord: [262, 330] },
  D: { root: 147, fifth: 110, octave: 294, chord: [294, 370] },
  Em: { root: 82, fifth: 123, octave: 165, chord: [247, 330] },
  F: { root: 87, fifth: 131, octave: 175, chord: [220, 262] },
  Am: { root: 110, fifth: 165, octave: 220, chord: [262, 330] },
  Bb: { root: 117, fifth: 87, octave: 233, chord: [233, 294] },
  Dm: { root: 147, fifth: 110, octave: 294, chord: [294, 349] },
  Gm: { root: 98, fifth: 147, octave: 196, chord: [233, 294] },
  A: { root: 110, fifth: 165, octave: 220, chord: [277, 330] },
  Cm: { root: 131, fifth: 98, octave: 262, chord: [262, 311] },
  Eb: { root: 156, fifth: 117, octave: 311, chord: [311, 392] },
};

/** Une mesure : son accord et une case de mélodie par pas. Un pas vaut une double croche, quatre font un temps. */
export interface Bar {
  chord: keyof typeof CHORDS;
  melody: number[];
  /** Remplace l'arrangement de l'air le temps de cette mesure. */
  arrangement?: Arrangement;
}

/** Un instrument : sa forme d'onde, sa hauteur par rapport à la note écrite et sa part du volume de la musique. */
export interface Instrument {
  wave: OscillatorType;
  pitchRatio: number;
  level: number;
}

/** Comment une mesure se joue : la basse et l'accord, pas par pas, et les instruments de la mélodie. */
export interface Arrangement {
  /** La note de basse de chaque pas où la basse joue. */
  bass: Partial<Record<number, "root" | "fifth" | "octave">>;
  bassInstrument: Instrument;
  bassDurationInSteps: number;
  stepsWithChord: number[];
  chordDurationInSteps: number;
  melodyInstruments: Instrument[];
  melodyDurationInSteps: number;
}

export interface Tune {
  stepSeconds: number;
  arrangement: Arrangement;
  bars: Bar[];
  /** Choisi, l'air remplace aussitôt celui qui joue, sans attendre la barre de mesure. */
  startsAtOnce?: true;
}
