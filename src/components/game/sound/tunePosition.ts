import { TuneName } from "./gameAudio";
import { TUNES } from "./tunes";

/** La place d'un pas dans la musique. */
export interface TunePosition {
  tune: TuneName;
  barIndex: number;
  stepInBar: number;
}

export const tuneStart = (tune: TuneName): TunePosition => ({ tune, barIndex: 0, stepInBar: 0 });

/** La place à jouer : sur une barre de mesure, un autre air choisi prend la suite depuis son début. */
export const positionToPlay = (position: TunePosition, chosenTune: TuneName): TunePosition =>
  position.stepInBar === 0 && position.tune !== chosenTune ? tuneStart(chosenTune) : position;

export const isReplacedAtOnceBy = (position: TunePosition, chosenTune: TuneName): boolean =>
  position.tune !== chosenTune && TUNES[chosenTune].startsAtOnce === true;

export const positionAfter = ({ tune, barIndex, stepInBar }: TunePosition): TunePosition => {
  const { bars } = TUNES[tune];
  if (stepInBar + 1 < bars[barIndex].melody.length) {
    return { tune, barIndex, stepInBar: stepInBar + 1 };
  }

  return { tune, barIndex: (barIndex + 1) % bars.length, stepInBar: 0 };
};
