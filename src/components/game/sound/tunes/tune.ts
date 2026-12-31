/** La basse et les deux notes de chaque accord, en hertz. */
export const CHORDS = {
  G: { root: 98, fifth: 147, chord: [247, 294] },
  C: { root: 131, fifth: 98, chord: [262, 330] },
  D: { root: 147, fifth: 110, chord: [294, 370] },
  Em: { root: 82, fifth: 123, chord: [247, 330] },
};

/** Une mesure : son accord et une case de mélodie par pas. Un pas vaut une double croche, quatre font un temps. */
export interface Bar {
  chord: keyof typeof CHORDS;
  melody: number[];
}

/** Ce que la basse et l'accord jouent dans chaque mesure, pas par pas. */
export interface Accompaniment {
  /** La note de basse de chaque pas où la basse joue. */
  bass: Partial<Record<number, "root" | "fifth">>;
  bassDurationInSteps: number;
  stepsWithChord: number[];
  chordDurationInSteps: number;
}

export interface Tune {
  stepSeconds: number;
  accompaniment: Accompaniment;
  bars: Bar[];
}
