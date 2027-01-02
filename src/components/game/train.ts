import { TICKS_PER_SECOND } from "../../game";

// The train passes behind the friterie, on a track along the map's y axis. It is scenery: the rules
// ignore it. Its place only depends on the current frame.

/** The length of the train, in map units. */
export const TRAIN_LENGTH = 780;

// One frame per tick.
const PERIOD_FRAMES = 30 * TICKS_PER_SECOND;
const FIRST_PASSAGE_FRAME = 4 * TICKS_PER_SECOND;
const SPEED = 9;
// The track, from one end to the other of what the camera can see.
const ENTRY_Y = 2900;
const EXIT_Y = -1100;
// The locomotive whistles when nearing the friterie.
const WHISTLE_Y = 1700;

/** The place of the front of the train on the track, or nothing when no train is passing. */
export const trainHeadAt = (frame: number): number | null => {
  if (frame < FIRST_PASSAGE_FRAME) {
    return null;
  }

  const head = ENTRY_Y - ((frame - FIRST_PASSAGE_FRAME) % PERIOD_FRAMES) * SPEED;

  return head + TRAIN_LENGTH < EXIT_Y ? null : head;
};

export const isTrainWhistling = (frame: number): boolean => {
  const head = trainHeadAt(frame);

  return head !== null && head <= WHISTLE_Y && head + SPEED > WHISTLE_Y;
};
