import { Arrangement, Instrument } from "./tune";

const BASS: Instrument = { wave: "triangle", pitchRatio: 1, level: 1 };
// Les boss : la même basse une octave plus bas, en dents de scie pour que les petits haut-parleurs la rendent.
const BOSS_BASS: Instrument = { wave: "sawtooth", pitchRatio: 0.5, level: 0.6 };
// Une note pincée résonne sur les pas qui la suivent, comme une corde.
const PLUCKED_MELODY: Pick<Arrangement, "melodyInstruments" | "melodyDurationInSteps"> = {
  melodyInstruments: [{ wave: "square", pitchRatio: 1, level: 0.25 }],
  melodyDurationInSteps: 4,
};
// La mélodie des boss, doublée à l'octave du dessous.
const HEAVY_MELODY: Pick<Arrangement, "melodyInstruments" | "melodyDurationInSteps"> = {
  melodyInstruments: [
    { wave: "square", pitchRatio: 1, level: 0.25 },
    { wave: "sawtooth", pitchRatio: 0.5, level: 0.3 },
  ],
  melodyDurationInSteps: 4,
};

/** La basse sur le premier et le troisième temps, alternant tonique et quinte ; l'accord répond « tchak » sur les deux autres. */
export const STRUM: Arrangement = {
  bass: { 0: "root", 8: "fifth" },
  bassInstrument: BASS,
  bassDurationInSteps: 4,
  stepsWithChord: [4, 12],
  chordDurationInSteps: 2,
  stepsWithDrum: [],
  ...PLUCKED_MELODY,
};

/** Un pas de cortège : la basse martèle chaque demi-temps, l'accord marque le deuxième et le quatrième temps. */
export const MARCH: Arrangement = {
  bass: { 0: "root", 2: "root", 4: "fifth", 6: "root", 8: "root", 10: "root", 12: "fifth", 14: "root" },
  bassInstrument: BOSS_BASS,
  bassDurationInSteps: 2,
  stepsWithChord: [4, 12],
  chordDurationInSteps: 2,
  stepsWithDrum: [0, 8],
  ...HEAVY_MELODY,
};

/** Une danse à trois temps : la basse sur chaque demi-temps, l'accord sur le deuxième et le troisième temps. */
export const MINUET: Arrangement = {
  bass: { 0: "root", 2: "root", 4: "fifth", 6: "root", 8: "fifth", 10: "root" },
  bassInstrument: BOSS_BASS,
  bassDurationInSteps: 2,
  stepsWithChord: [4, 8],
  chordDurationInSteps: 2,
  stepsWithDrum: [0],
  ...HEAVY_MELODY,
};

/** Un galop : la basse saute de la tonique à la quinte à chaque demi-temps, l'accord tombe à contretemps. */
export const GALLOP: Arrangement = {
  bass: { 0: "root", 2: "fifth", 4: "root", 6: "fifth", 8: "root", 10: "fifth", 12: "root", 14: "fifth" },
  bassInstrument: BOSS_BASS,
  bassDurationInSteps: 2,
  stepsWithChord: [2, 6, 10, 14],
  chordDurationInSteps: 2,
  stepsWithDrum: [0, 4, 6, 8, 12, 14],
  ...HEAVY_MELODY,
};

const ALARM_MELODY: Pick<Arrangement, "melodyInstruments" | "melodyDurationInSteps"> = {
  melodyInstruments: [
    { wave: "square", pitchRatio: 1, level: 0.7 },
    { wave: "sawtooth", pitchRatio: 0.5, level: 0.8 },
  ],
  melodyDurationInSteps: 6,
};

/** L'alarme d'un boss : des sonneries graves et tenues sur une basse qui bat chaque demi-temps, sans accord. */
export const ALARM: Arrangement = {
  bass: { 0: "root", 2: "root", 4: "root", 6: "root", 8: "root", 10: "root", 12: "root", 14: "root" },
  bassInstrument: BOSS_BASS,
  bassDurationInSteps: 2,
  stepsWithChord: [],
  chordDurationInSteps: 2,
  stepsWithDrum: [0, 8],
  ...ALARM_MELODY,
};

/** L'alarme des deux boss : le tambour y frappe chaque temps. */
export const ALARM_WITH_DRUM_ON_EVERY_BEAT: Arrangement = { ...ALARM, stepsWithDrum: [0, 4, 8, 12] };
