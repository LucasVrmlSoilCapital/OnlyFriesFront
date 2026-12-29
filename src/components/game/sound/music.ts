import { playVoice } from "./synth";
import { MUSIC_VOLUME } from "./volumes";

// Une petite polka de kermesse : la basse fait « poum », l'accord répond « tchak », la mélodie sautille.
const STEP_SECONDS = 0.21;
const SCHEDULE_EVERY_MS = 60;
const SCHEDULE_AHEAD_SECONDS = 0.3;
const STEPS_PER_BAR = 4;

const CHORDS = {
  C: { bass: 131, fifth: 98, chord: [262, 330] },
  F: { bass: 87, fifth: 131, chord: [262, 349] },
  G: { bass: 98, fifth: 147, chord: [247, 294] },
  Am: { bass: 110, fifth: 82, chord: [262, 330] },
};

const BARS: (keyof typeof CHORDS)[] = ["C", "F", "G", "C", "Am", "F", "G", "C"];

// Une note par temps, quatre temps par mesure, en hertz. Zéro : un silence.
const MELODY = [
  [523, 659, 784, 659], [698, 0, 880, 698], [587, 784, 988, 784], [1047, 784, 523, 0],
  [880, 0, 659, 880], [698, 880, 1047, 880], [988, 880, 784, 587], [523, 0, 1047, 0],
].flat();

/** Joue la boucle jusqu'à ce que la fonction renvoyée soit appelée. */
export const startMusicLoop = (context: AudioContext): (() => void) => {
  const output = context.createGain();
  output.gain.value = MUSIC_VOLUME;
  output.connect(context.destination);
  let step = 0;
  let nextStepAt = context.currentTime;

  // Les notes sont programmées un peu à l'avance : un minuteur en retard ne fait pas boiter la musique.
  const schedule = () => {
    // Après un onglet en arrière-plan, la musique reprend ici au lieu de rattraper son retard.
    nextStepAt = Math.max(nextStepAt, context.currentTime);
    while (nextStepAt < context.currentTime + SCHEDULE_AHEAD_SECONDS) {
      scheduleStep(context, output, step, nextStepAt);
      nextStepAt += STEP_SECONDS;
      step = (step + 1) % MELODY.length;
    }
  };

  schedule();
  const timer = window.setInterval(schedule, SCHEDULE_EVERY_MS);

  return () => {
    window.clearInterval(timer);
    output.disconnect();
  };
};

export const scheduleStep = (context: BaseAudioContext, output: AudioNode, step: number, startAt: number) => {
  const { bass, fifth, chord } = CHORDS[BARS[Math.floor(step / STEPS_PER_BAR)]];
  const beat = step % STEPS_PER_BAR;
  const play = (wave: OscillatorType, pitch: number, duration: number, level: number) =>
    playVoice(context, output, { wave, delay: 0, duration, startHertz: pitch, endHertz: pitch, level }, startAt, 1);

  // Temps pairs : la basse. Temps impairs : l'accord.
  if (beat % 2 === 0) {
    play("triangle", beat === 0 ? bass : fifth, STEP_SECONDS, 1);
  } else {
    chord.forEach((pitch) => play("triangle", pitch, STEP_SECONDS / 2, 0.45));
  }
  if (MELODY[step] > 0) {
    play("square", MELODY[step], STEP_SECONDS * 0.8, 0.25);
  }
};
