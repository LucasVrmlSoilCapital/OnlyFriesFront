import { BIG_LEAF, ENEMIES } from "./config";
import { addPoints, pointBetween, vectorTowards } from "./geometry";
import { BigLeaf, Enemy, GameState, Point, StepResult } from "./state";

/** Vrai quand la prochaine volée de ce légume est sa grande feuille. */
export const isBigLeafNext = ({ kind, volleysFired }: Enemy): boolean => {
  const { bigLeaf } = ENEMIES[kind];

  return bigLeaf !== undefined && volleysFired % bigLeaf.everyVolleys === 1;
};

export const bigLeafThrownBy = (thrower: Enemy, id: number, target: Point): BigLeaf => {
  const { position } = thrower;
  const turnPoint = addPoints(position, vectorTowards(position, target, BIG_LEAF.reach));

  return { id, position, throwerId: thrower.id, thrownFrom: position, turnPoint, ticksFlown: 0 };
};

export const moveBigLeaves = (state: GameState): StepResult => {
  const bigLeaves = state.bigLeaves.flatMap((leaf) => {
    const thrower = state.enemies.find((enemy) => enemy.id === leaf.throwerId);
    const ticksFlown = leaf.ticksFlown + 1;
    if (thrower === undefined || ticksFlown > 2 * BIG_LEAF.legTicks) {
      return [];
    }

    return [{ ...leaf, ticksFlown, position: bigLeafPositionAt(leaf, ticksFlown, thrower.position) }];
  });

  return { state: { ...state, bigLeaves }, events: [] };
};

/** La place de la feuille après `ticksFlown` ticks de vol, quand son lanceur est en `throwerPosition`. */
const bigLeafPositionAt = (leaf: BigLeaf, ticksFlown: number, throwerPosition: Point): Point => {
  const { thrownFrom, turnPoint } = leaf;
  const { legTicks, curve } = BIG_LEAF;
  if (ticksFlown <= legTicks) {
    const outwardShareLeft = 1 - ticksFlown / legTicks;
    // Elle freine jusqu'au demi-tour.
    return pointBetween(thrownFrom, turnPoint, 1 - outwardShareLeft * outwardShareLeft);
  }

  const returnShare = ticksFlown / legTicks - 1;
  const perpendicular = { x: thrownFrom.y - turnPoint.y, y: turnPoint.x - thrownFrom.x };
  const curveOffset = vectorTowards({ x: 0, y: 0 }, perpendicular, curve * 4 * returnShare * (1 - returnShare));

  // Elle repart doucement, puis accélère vers son lanceur.
  return addPoints(pointBetween(turnPoint, throwerPosition, returnShare * returnShare), curveOffset);
};
