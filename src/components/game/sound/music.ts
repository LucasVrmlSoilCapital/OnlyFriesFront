import { playVoice } from "./synth";
import { MUSIC_VOLUME } from "./volumes";

// Un air de country original : la basse alterne tonique et quinte, l'accord répond « tchak », la mélodie est pincée comme un banjo.
// Un pas vaut une double croche : quatre pas par temps, à 107 temps par minute.
const STEP_SECONDS = 0.14;
const SCHEDULE_EVERY_MS = 60;
const SCHEDULE_AHEAD_SECONDS = 0.3;
const STEPS_PER_BEAT = 4;
const BEATS_PER_BAR = 4;
const STEPS_PER_BAR = BEATS_PER_BAR * STEPS_PER_BEAT;
// Une note pincée résonne sur les pas qui la suivent, comme une corde.
const PLUCK_STEPS = 4;

const CHORDS = {
  G: { root: 98, fifth: 147, chord: [247, 294] },
  C: { root: 131, fifth: 98, chord: [262, 330] },
  D: { root: 147, fifth: 110, chord: [294, 370] },
  Em: { root: 82, fifth: 123, chord: [247, 330] },
};

// Les notes de la mélodie, en hertz. « S » marque un dièse.
const D4 = 294;
const E4 = 330;
const FS4 = 370;
const G4 = 392;
const A4 = 440;
const B4 = 494;
const C5 = 523;
const D5 = 587;
const E5 = 659;
const FS5 = 740;
const G5 = 784;
const A5 = 880;
const B5 = 988;
const REST = 0;

/** Une mesure à quatre temps : son accord et une case de mélodie par pas. */
interface Bar {
  chord: keyof typeof CHORDS;
  melody: number[];
}

const TUNE: Bar[] = [
  {
    chord: "G",
    melody: [
      G4, REST, B4, REST, D5, G4, B4, D5,
      E5, REST, D5, REST, B4, REST, REST, REST,
    ],
  },
  {
    chord: "G",
    melody: [
      D5, REST, B4, REST, G5, REST, D5, REST,
      B4, A4, G4, A4, B4, REST, D4, REST,
    ],
  },
  {
    chord: "C",
    melody: [
      E4, REST, G4, REST, C5, E4, G4, C5,
      E5, REST, C5, REST, G4, REST, REST, REST,
    ],
  },
  {
    chord: "G",
    melody: [
      B4, REST, D5, REST, G5, E5, D5, B4,
      D5, REST, REST, REST, REST, REST, D5, E5,
    ],
  },
  {
    chord: "Em",
    melody: [
      E5, REST, B4, REST, G4, B4, E5, B4,
      G5, REST, E5, REST, B4, REST, REST, REST,
    ],
  },
  {
    chord: "C",
    melody: [
      C5, REST, E5, REST, G5, E5, C5, E5,
      A5, REST, G5, REST, E5, REST, REST, REST,
    ],
  },
  {
    chord: "D",
    melody: [
      FS5, REST, D5, REST, A4, D5, FS5, D5,
      A5, REST, FS5, REST, D5, REST, E5, REST,
    ],
  },
  {
    chord: "D",
    melody: [
      FS5, E5, D5, C5, A4, REST, D5, REST,
      A4, REST, REST, REST, D4, E4, FS4, REST,
    ],
  },
  {
    chord: "G",
    melody: [
      G4, B4, D5, G5, D5, REST, B4, REST,
      E5, D5, B4, REST, G4, REST, REST, REST,
    ],
  },
  {
    chord: "G",
    melody: [
      G5, REST, D5, REST, B4, D5, G5, D5,
      B5, REST, A5, REST, G5, REST, REST, REST,
    ],
  },
  {
    chord: "C",
    melody: [
      E5, G5, E5, C5, G4, REST, C5, REST,
      E5, REST, D5, REST, C5, REST, E5, REST,
    ],
  },
  {
    chord: "G",
    melody: [
      D5, REST, G4, REST, B4, D5, B4, G4,
      A4, REST, B4, REST, D5, REST, REST, REST,
    ],
  },
  {
    chord: "Em",
    melody: [
      G5, E5, B4, E5, G5, REST, B5, REST,
      G5, REST, REST, REST, E5, REST, D5, REST,
    ],
  },
  {
    chord: "C",
    melody: [
      C5, REST, G4, REST, E5, C5, G5, E5,
      C5, REST, D5, REST, E5, REST, G5, REST,
    ],
  },
  {
    chord: "D",
    melody: [
      FS5, A5, FS5, D5, E5, FS5, E5, D5,
      C5, REST, B4, REST, A4, REST, FS4, REST,
    ],
  },
  {
    chord: "G",
    melody: [
      G4, REST, B4, REST, D5, REST, G5, REST,
      REST, REST, D4, REST, E4, REST, FS4, REST,
    ],
  },
];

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
      step = (step + 1) % (TUNE.length * STEPS_PER_BAR);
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
  const bar = TUNE[Math.floor(step / STEPS_PER_BAR)];
  const stepInBar = step % STEPS_PER_BAR;
  const play = (wave: OscillatorType, pitch: number, steps: number, level: number) =>
    playVoice(context, output, { wave, delay: 0, duration: STEP_SECONDS * steps, startHertz: pitch, endHertz: pitch, level }, startAt, 1);

  if (stepInBar % STEPS_PER_BEAT === 0) {
    const { root, fifth, chord } = CHORDS[bar.chord];
    const beat = stepInBar / STEPS_PER_BEAT;
    // Premier et troisième temps : la basse. Deuxième et quatrième : l'accord.
    if (beat % 2 === 0) {
      play("triangle", beat === 0 ? root : fifth, STEPS_PER_BEAT, 1);
    } else {
      chord.forEach((pitch) => play("triangle", pitch, STEPS_PER_BEAT / 2, 0.45));
    }
  }
  const pitch = bar.melody[stepInBar];
  if (pitch !== REST) {
    play("square", pitch, PLUCK_STEPS, 0.25);
  }
};
