import { TICKS_PER_SECOND } from "../../game";

// Le train passe derrière la friterie, sur une voie le long de l'axe y de la carte. C'est du décor : les règles
// l'ignorent. Sa place ne dépend que de l'image en cours.

/** La longueur du convoi, en unités de la carte. */
export const TRAIN_LENGTH = 780;

// Une image par tick.
const PERIOD_FRAMES = 30 * TICKS_PER_SECOND;
const FIRST_PASSAGE_FRAME = 4 * TICKS_PER_SECOND;
const SPEED = 9;
// La voie, d'un bout à l'autre de ce que la caméra peut voir.
const ENTRY_Y = 2900;
const EXIT_Y = -1100;
// La locomotive siffle en approchant de la friterie.
const WHISTLE_Y = 1700;

/** La place de l'avant du train sur la voie, ou rien quand aucun train ne passe. */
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
