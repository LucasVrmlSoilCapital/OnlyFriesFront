import { TuneName } from "./gameAudio";
import { playVoice } from "./synth";
import { isReplacedAtOnceBy, positionAfter, positionToPlay, tuneStart } from "./tunePosition";
import { TUNES } from "./tunes";
import { REST } from "./tunes/notes";
import { Bar, CHORDS, Tune } from "./tunes/tune";
import { MUSIC_VOLUME } from "./volumes";

const SCHEDULE_EVERY_MS = 60;
const SCHEDULE_AHEAD_SECONDS = 0.3;
// Une note pincée résonne sur les pas qui la suivent, comme une corde.
const PLUCK_STEPS = 4;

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
  const play = (wave: OscillatorType, pitch: number, steps: number, level: number) =>
    playVoice(context, output, { wave, delay: 0, duration: tune.stepSeconds * steps, startHertz: pitch, endHertz: pitch, level }, startAt, 1);

  const { bass, bassDurationInSteps, stepsWithChord, chordDurationInSteps } = tune.accompaniment;
  const { chord, ...bassPitches } = CHORDS[bar.chord];
  const bassNote = bass[stepInBar];
  if (bassNote !== undefined) {
    play("triangle", bassPitches[bassNote], bassDurationInSteps, 1);
  }
  if (stepsWithChord.includes(stepInBar)) {
    chord.forEach((pitch) => play("triangle", pitch, chordDurationInSteps, 0.45));
  }
  const pitch = bar.melody[stepInBar];
  if (pitch !== REST) {
    play("square", pitch, PLUCK_STEPS, 0.25);
  }
};
