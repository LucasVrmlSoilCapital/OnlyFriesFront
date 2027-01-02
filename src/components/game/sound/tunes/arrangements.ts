import { Arrangement, Instrument } from "./tune";

const BASS: Instrument = { wave: "triangle", pitchRatio: 1, level: 1 };
// The bosses: the same bass one octave lower, as a sawtooth so that small speakers render it.
const BOSS_BASS: Instrument = { wave: "sawtooth", pitchRatio: 0.5, level: 0.6 };
// A plucked note rings over the following steps, like a string.
const PLUCKED_MELODY: Pick<Arrangement, "melodyInstruments" | "melodyDurationInSteps"> = {
  melodyInstruments: [{ wave: "square", pitchRatio: 1, level: 0.25 }],
  melodyDurationInSteps: 4,
};
// The bosses' melody, doubled an octave below.
const HEAVY_MELODY: Pick<Arrangement, "melodyInstruments" | "melodyDurationInSteps"> = {
  melodyInstruments: [
    { wave: "square", pitchRatio: 1, level: 0.25 },
    { wave: "sawtooth", pitchRatio: 0.5, level: 0.3 },
  ],
  melodyDurationInSteps: 4,
};

/** Bass on beats one and three, alternating root and fifth; the chord answers "chak" on the two others. */
export const STRUM: Arrangement = {
  bass: { 0: "root", 8: "fifth" },
  bassInstrument: BASS,
  bassDurationInSteps: 4,
  stepsWithChord: [4, 12],
  chordDurationInSteps: 2,
  stepsWithDrum: [],
  ...PLUCKED_MELODY,
};

/** A procession step: the bass pounds each half beat, the chord marks the second and fourth beats. */
export const MARCH: Arrangement = {
  bass: { 0: "root", 2: "root", 4: "fifth", 6: "root", 8: "root", 10: "root", 12: "fifth", 14: "root" },
  bassInstrument: BOSS_BASS,
  bassDurationInSteps: 2,
  stepsWithChord: [4, 12],
  chordDurationInSteps: 2,
  stepsWithDrum: [0, 8],
  ...HEAVY_MELODY,
};

/** A dance in three time: the bass on each half beat, the chord on the second and third beats. */
export const MINUET: Arrangement = {
  bass: { 0: "root", 2: "root", 4: "fifth", 6: "root", 8: "fifth", 10: "root" },
  bassInstrument: BOSS_BASS,
  bassDurationInSteps: 2,
  stepsWithChord: [4, 8],
  chordDurationInSteps: 2,
  stepsWithDrum: [0],
  ...HEAVY_MELODY,
};

/** A gallop: the bass jumps from root to fifth at each half beat, the chord falls off the beat. */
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

/** A boss alarm: low held rings over a bass beating each half beat, without chords. */
export const ALARM: Arrangement = {
  bass: { 0: "root", 2: "root", 4: "root", 6: "root", 8: "root", 10: "root", 12: "root", 14: "root" },
  bassInstrument: BOSS_BASS,
  bassDurationInSteps: 2,
  stepsWithChord: [],
  chordDurationInSteps: 2,
  stepsWithDrum: [0, 8],
  ...ALARM_MELODY,
};

/** The alarm of the two bosses: the drum hits each beat there. */
export const ALARM_WITH_DRUM_ON_EVERY_BEAT: Arrangement = { ...ALARM, stepsWithDrum: [0, 4, 8, 12] };
