import { TuneName } from "./gameAudio";
import { playVoice } from "./synth";
import { isReplacedAtOnceBy, positionAfter, positionToPlay, tuneStart } from "./tunePosition";
import { TUNES } from "./tunes";
import { REST } from "./tunes/notes";
import { Bar, CHORDS, Instrument, Tune } from "./tunes/tune";
import { MUSIC_VOLUME } from "./volumes";

const SCHEDULE_EVERY_MS = 60;
const SCHEDULE_AHEAD_SECONDS = 0.3;
const CHORD_INSTRUMENT: Instrument = { wave: "triangle", pitchRatio: 1, level: 0.45 };
// Un coup de tambour : un souffle grave et bref.
const DRUM_BEAT = { wave: "noise", delay: 0, duration: 0.12, startHertz: 600, endHertz: 60, level: 1.5 } as const;

/**
 * Joue en boucle l'air choisi jusqu'à ce que la fonction renvoyée soit appelée. Un nouveau choix prend la suite sur la
 * barre de mesure suivante, ou aussitôt si son air le demande.
 */
export const startMusicLoop = (context: AudioContext, chosenTune: () => TuneName): (() => void) => {
  let output = connectMusicOutput(context);
  let position = tuneStart(chosenTune());
  let nextStepAt = context.currentTime;

  // Les notes sont programmées un peu à l'avance : un minuteur en retard ne fait pas boiter la musique.
  const schedule = () => {
    if (isReplacedAtOnceBy(position, chosenTune())) {
      // Les notes de l'air remplacé déjà programmées se taisent avec sa sortie.
      output.disconnect();
      output = connectMusicOutput(context);
      position = tuneStart(chosenTune());
      nextStepAt = context.currentTime;
    }

    // Après un onglet en arrière-plan, la musique reprend ici au lieu de rattraper son retard.
    nextStepAt = Math.max(nextStepAt, context.currentTime);
    while (nextStepAt < context.currentTime + SCHEDULE_AHEAD_SECONDS) {
      position = positionToPlay(position, chosenTune());
      const tune = TUNES[position.tune];
      scheduleStep(context, output, tune, tune.bars[position.barIndex], position.stepInBar, nextStepAt);
      nextStepAt += tune.stepSeconds;
      position = positionAfter(position);
    }
  };

  schedule();
  const timer = window.setInterval(schedule, SCHEDULE_EVERY_MS);

  return () => {
    window.clearInterval(timer);
    output.disconnect();
  };
};

const connectMusicOutput = (context: AudioContext): GainNode => {
  const output = context.createGain();
  output.gain.value = MUSIC_VOLUME;
  output.connect(context.destination);

  return output;
};

const scheduleStep = (context: BaseAudioContext, output: AudioNode, tune: Tune, bar: Bar, stepInBar: number, startAt: number) => {
  const play = ({ wave, pitchRatio, level }: Instrument, pitch: number, steps: number) => {
    const hertz = pitch * pitchRatio;
    playVoice(context, output, { wave, delay: 0, duration: tune.stepSeconds * steps, startHertz: hertz, endHertz: hertz, level }, startAt, 1);
  };

  const arrangement = bar.arrangement ?? tune.arrangement;
  const { bass, bassInstrument, bassDurationInSteps, stepsWithChord, chordDurationInSteps } = arrangement;
  const { stepsWithDrum, melodyInstruments, melodyDurationInSteps } = arrangement;
  const { chord, ...bassPitches } = CHORDS[bar.chord];
  const bassNote = bass[stepInBar];
  if (bassNote !== undefined) {
    play(bassInstrument, bassPitches[bassNote], bassDurationInSteps);
  }
  if (stepsWithChord.includes(stepInBar)) {
    chord.forEach((pitch) => play(CHORD_INSTRUMENT, pitch, chordDurationInSteps));
  }
  if (stepsWithDrum.includes(stepInBar)) {
    playVoice(context, output, DRUM_BEAT, startAt, 1);
  }
  const pitch = bar.melody[stepInBar];
  if (pitch !== REST) {
    melodyInstruments.forEach((instrument) => play(instrument, pitch, melodyDurationInSteps));
  }
};
