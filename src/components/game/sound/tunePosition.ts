import { TuneName } from "./gameAudio";
import { TUNES } from "./tunes";

/** The place of a step in the music. */
export interface TunePosition {
  tune: TuneName;
  barIndex: number;
  stepInBar: number;
}

export const tuneStart = (tune: TuneName): TunePosition => ({ tune, barIndex: 0, stepInBar: 0 });

/** The place to play: on a bar line, another chosen tune takes over from its start. */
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
