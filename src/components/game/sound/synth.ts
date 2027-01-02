import { SoundName } from "./gameAudio";
import { SOUND_VOLUMES } from "./volumes";

/** A note or a noise: when, how long and from which pitch to which pitch it slides. */
interface Voice {
  wave: OscillatorType | "noise";
  /** In seconds after the start of the sound. */
  delay: number;
  duration: number;
  /** In hertz: the pitch of the note, or the filter cutoff for a noise. */
  startHertz: number;
  endHertz: number;
  /** The share of the sound's volume given to this voice. */
  level: number;
}

const note = (wave: OscillatorType, delay: number, duration: number, startHertz: number, endHertz = startHertz, level = 1): Voice => ({
  wave,
  delay,
  duration,
  startHertz,
  endHertz,
  level,
});

const noise = (delay: number, duration: number, startHertz: number, endHertz: number, level = 1): Voice => ({
  wave: "noise",
  delay,
  duration,
  startHertz,
  endHertz,
  level,
});

const SOUND_VOICES: Record<SoundName, Voice[]> = {
  // The pot's "splurt": a puff and a falling note.
  shot: [noise(0, 0.07, 1800, 500), note("triangle", 0, 0.08, 420, 140)],
  // The fork's "fwit": a short rising puff and a small wooden snap.
  forkThrow: [noise(0, 0.09, 900, 4200, 0.8), note("triangle", 0, 0.03, 1100, 600, 0.6)],
  enemyHit: [note("square", 0, 0.06, 300, 160, 0.5), noise(0, 0.05, 900, 400)],
  playerHit: [note("sawtooth", 0, 0.25, 220, 70), noise(0, 0.12, 1200, 200, 0.6)],
  explosion: [noise(0, 0.5, 2200, 90), note("sine", 0, 0.35, 120, 40)],
  // A rising "pschh" of gas and a small sob.
  onionCloudRelease: [noise(0, 0.35, 500, 2600, 0.8), note("sine", 0.1, 0.12, 620, 480, 0.6), note("sine", 0.25, 0.2, 560, 330, 0.6)],
  // A muffled "splotch", then a high sniffle.
  onionCloudCatch: [noise(0, 0.14, 2600, 300), note("triangle", 0.1, 0.08, 500, 900, 0.7), note("triangle", 0.22, 0.22, 950, 520, 0.7)],
  // The kernel's "pop": a dry snap and a rising note.
  pop: [noise(0, 0.04, 3200, 900), note("sine", 0, 0.07, 500, 1100, 0.7)],
  // A "whoosh": the torn floret leaving.
  floretThrow: [noise(0, 0.14, 600, 2400, 0.6), note("triangle", 0, 0.14, 200, 560, 0.8)],
  // A flare: a puff that opens then falls, and three crackles.
  fireTrail: [noise(0, 0.4, 700, 1500, 0.8), ...[0.08, 0.17, 0.29].map((delay) => noise(delay, 0.03, 4200, 2500))],
  // Three flame "whooshes" in quick succession, over a dull thud.
  fireBalls: [note("triangle", 0, 0.2, 420, 110, 0.7), ...[0, 0.07, 0.14].map((delay) => noise(delay, 0.16, 2800, 600, 0.8))],
  pickup: [note("sine", 0, 0.09, 660), note("sine", 0.08, 0.16, 990)],
  wave: [note("triangle", 0, 0.14, 392), note("triangle", 0.12, 0.14, 523), note("triangle", 0.24, 0.3, 659)],
  gameOver: [
    note("triangle", 0, 0.22, 392),
    note("triangle", 0.22, 0.22, 370),
    note("triangle", 0.44, 0.22, 349),
    note("triangle", 0.66, 0.7, 330, 247),
  ],
  // A "vroom": a rising puff.
  sprint: [noise(0, 0.28, 300, 2400), note("sine", 0, 0.18, 180, 420, 0.5)],
  // Two two-note whistle blows, then a few puffs from the locomotive.
  train: [
    ...[0, 0.35].flatMap((delay) => [note("triangle", delay, 0.28, 587), note("triangle", delay, 0.28, 740, 740, 0.7)]),
    ...[0.8, 1.05, 1.3, 1.55, 1.8].map((delay) => noise(delay, 0.13, 900, 250, 0.8)),
  ],
};

const ATTACK_SECONDS = 0.005;
const SILENCE = 0.001;

export const playSound = (context: BaseAudioContext, name: SoundName) => {
  for (const voice of SOUND_VOICES[name]) {
    playVoice(context, context.destination, voice, context.currentTime, SOUND_VOLUMES[name]);
  }
};

/** Plays a voice into `destination`, from the context's time `startAt`. */
export const playVoice = (
  context: BaseAudioContext,
  destination: AudioNode,
  voice: Voice,
  startAt: number,
  volume: number,
) => {
  const voiceStart = startAt + voice.delay;
  const end = voiceStart + voice.duration;
  const gain = context.createGain();
  // A soft rise and fall: no click.
  gain.gain.setValueAtTime(SILENCE, voiceStart);
  gain.gain.linearRampToValueAtTime(volume * voice.level, voiceStart + ATTACK_SECONDS);
  gain.gain.exponentialRampToValueAtTime(SILENCE, end);
  gain.connect(destination);

  const { source, pitch, output } = voice.wave === "noise" ? createNoise(context, voice.duration) : createTone(context, voice.wave);
  pitch.setValueAtTime(voice.startHertz, voiceStart);
  pitch.exponentialRampToValueAtTime(voice.endHertz, end);
  output.connect(gain);
  source.start(voiceStart);
  source.stop(end);
};

const createTone = (context: BaseAudioContext, wave: OscillatorType) => {
  const oscillator = context.createOscillator();
  oscillator.type = wave;

  return { source: oscillator, pitch: oscillator.frequency, output: oscillator as AudioNode };
};

// A puff: randomness run through a closing filter.
const createNoise = (context: BaseAudioContext, duration: number) => {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) {
    samples[index] = Math.random() * 2 - 1;
  }

  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  source.connect(filter);

  return { source, pitch: filter.frequency, output: filter as AudioNode };
};
