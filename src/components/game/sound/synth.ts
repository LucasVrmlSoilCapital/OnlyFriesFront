import { SoundName } from "./gameAudio";
import { SOUND_VOLUMES } from "./volumes";

/** Une note ou un bruit : quand, combien de temps et de quelle hauteur à quelle hauteur il glisse. */
interface Voice {
  wave: OscillatorType | "noise";
  /** En secondes après le début du son. */
  delay: number;
  duration: number;
  /** En hertz : la hauteur de la note, ou la coupure du filtre pour un bruit. */
  startHertz: number;
  endHertz: number;
  /** La part du volume du son donnée à cette voix. */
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
  // Le « splurt » du pot : un souffle et une note qui tombe.
  shot: [noise(0, 0.07, 1800, 500), note("triangle", 0, 0.08, 420, 140)],
  // Le « fwit » de la fourchette : un souffle bref qui monte et un petit claquement de bois.
  forkThrow: [noise(0, 0.09, 900, 4200, 0.8), note("triangle", 0, 0.03, 1100, 600, 0.6)],
  enemyHit: [note("square", 0, 0.06, 300, 160, 0.5), noise(0, 0.05, 900, 400)],
  playerHit: [note("sawtooth", 0, 0.25, 220, 70), noise(0, 0.12, 1200, 200, 0.6)],
  explosion: [noise(0, 0.5, 2200, 90), note("sine", 0, 0.35, 120, 40)],
  // Un « pschh » de gaz qui monte et un petit sanglot.
  onionCloudRelease: [noise(0, 0.35, 500, 2600, 0.8), note("sine", 0.1, 0.12, 620, 480, 0.6), note("sine", 0.25, 0.2, 560, 330, 0.6)],
  // Un « splotch » qui étouffe, puis un reniflement aigu.
  onionCloudCatch: [noise(0, 0.14, 2600, 300), note("triangle", 0.1, 0.08, 500, 900, 0.7), note("triangle", 0.22, 0.22, 950, 520, 0.7)],
  // Le « pop » du grain : un claquement sec et une note qui monte.
  pop: [noise(0, 0.04, 3200, 900), note("sine", 0, 0.07, 500, 1100, 0.7)],
  // Un « fiou » : le fleuron arraché qui part.
  floretThrow: [noise(0, 0.14, 600, 2400, 0.6), note("triangle", 0, 0.14, 200, 560, 0.8)],
  // Une flambée : un souffle qui s'ouvre puis retombe, et trois crépitements.
  fireTrail: [noise(0, 0.4, 700, 1500, 0.8), ...[0.08, 0.17, 0.29].map((delay) => noise(delay, 0.03, 4200, 2500))],
  // Trois « fiou » de flamme coup sur coup, sur un coup sourd.
  fireBalls: [note("triangle", 0, 0.2, 420, 110, 0.7), ...[0, 0.07, 0.14].map((delay) => noise(delay, 0.16, 2800, 600, 0.8))],
  pickup: [note("sine", 0, 0.09, 660), note("sine", 0.08, 0.16, 990)],
  wave: [note("triangle", 0, 0.14, 392), note("triangle", 0.12, 0.14, 523), note("triangle", 0.24, 0.3, 659)],
  gameOver: [
    note("triangle", 0, 0.22, 392),
    note("triangle", 0.22, 0.22, 370),
    note("triangle", 0.44, 0.22, 349),
    note("triangle", 0.66, 0.7, 330, 247),
  ],
  // Un « vroum » : un souffle qui monte.
  sprint: [noise(0, 0.28, 300, 2400), note("sine", 0, 0.18, 180, 420, 0.5)],
  // Deux coups de sifflet à deux notes, puis quelques bouffées de la locomotive.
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

/** Joue une voix dans `destination`, à partir de l'instant `startAt` du contexte. */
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
  // Une montée et une descente douces : pas de clic.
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

// Un souffle : du hasard passé dans un filtre qui se ferme.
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
