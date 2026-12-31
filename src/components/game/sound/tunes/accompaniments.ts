import { Accompaniment } from "./tune";

/** La basse sur le premier et le troisième temps, alternant tonique et quinte ; l'accord répond « tchak » sur les deux autres. */
export const STRUM: Accompaniment = { bass: { 0: "root", 8: "fifth" }, bassDurationInSteps: 4, stepsWithChord: [4, 12], chordDurationInSteps: 2 };

/** Un pas de cortège : la basse martèle chaque demi-temps, l'accord marque le deuxième et le quatrième temps. */
export const MARCH: Accompaniment = {
  bass: { 0: "root", 2: "root", 4: "fifth", 6: "root", 8: "root", 10: "root", 12: "fifth", 14: "root" },
  bassDurationInSteps: 2,
  stepsWithChord: [4, 12],
  chordDurationInSteps: 2,
};

/** Une danse à trois temps : la basse sur chaque demi-temps, l'accord sur le deuxième et le troisième temps. */
export const MINUET: Accompaniment = {
  bass: { 0: "root", 2: "root", 4: "fifth", 6: "root", 8: "fifth", 10: "root" },
  bassDurationInSteps: 2,
  stepsWithChord: [4, 8],
  chordDurationInSteps: 2,
};

/** Un galop : la basse saute d'une octave à chaque demi-temps, l'accord tombe à contretemps. */
export const GALLOP: Accompaniment = {
  bass: { 0: "root", 2: "octave", 4: "root", 6: "octave", 8: "root", 10: "octave", 12: "root", 14: "octave" },
  bassDurationInSteps: 2,
  stepsWithChord: [2, 6, 10, 14],
  chordDurationInSteps: 2,
};
