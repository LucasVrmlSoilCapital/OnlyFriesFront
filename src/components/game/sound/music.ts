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
// A drum hit: a low, short puff.
const DRUM_BEAT = { wave: "noise", delay: 0, duration: 0.12, startHertz: 600, endHertz: 60, level: 1.5 } as const;

/**
 * Loops the chosen tune until the returned function is called. A new choice takes over at the
 * next bar, or at once if its tune asks for it.
 */
export const startMusicLoop = (context: AudioContext, chosenTune: () => TuneName): (() => void) => {
  let output = connectMusicOutput(context);
  let position = tuneStart(chosenTune());
  let nextStepAt = context.currentTime;

  // Notes are scheduled a bit in advance: a late timer does not make the music limp.
  const schedule = () => {
    if (isReplacedAtOnceBy(position, chosenTune())) {
      // The already scheduled notes of the replaced tune go silent with its output.
      output.disconnect();
      output = connectMusicOutput(context);
      position = tuneStart(chosenTune());
      nextStepAt = context.currentTime;
    }

    // After a background tab, the music resumes here instead of catching up.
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
