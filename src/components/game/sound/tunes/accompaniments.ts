import { Accompaniment } from "./tune";

/** La basse sur le premier et le troisième temps, alternant tonique et quinte ; l'accord répond « tchak » sur les deux autres. */
export const STRUM: Accompaniment = { bass: { 0: "root", 8: "fifth" }, bassDurationInSteps: 4, stepsWithChord: [4, 12], chordDurationInSteps: 2 };
