import { BIG_LEAF, ENEMIES } from "./config";
import { addPoints, distanceBetween, pointBetween, vectorTowards } from "./geometry";
import { BigLeaf, Enemy, GameState, Point, StepResult } from "./state";

/** Vrai quand la prochaine salve de ce légume est sa grande feuille. */
export const isBigLeafNext = ({ kind, salvosFired }: Enemy): boolean => {
  const { bigLeaf } = ENEMIES[kind];

  return bigLeaf !== undefined && salvosFired % bigLeaf.everySalvos === 1;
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

    const turnPoint = ticksFlown <= BIG_LEAF.legTicks ? turnPointMovedToward(leaf, state.player.position) : leaf.turnPoint;
    const position = bigLeafPositionAt({ ...leaf, turnPoint }, ticksFlown, thrower.position);

    return [{ ...leaf, ticksFlown, turnPoint, position }];
  });

  return { state: { ...state, bigLeaves }, events: [] };
};

/** Le demi-tour glisse vers la mascotte, sans dépasser la portée de la feuille. */
const turnPointMovedToward = ({ thrownFrom, turnPoint }: BigLeaf, playerPosition: Point): Point => {
  const stepLength = Math.min(BIG_LEAF.turnPointSpeed, distanceBetween(turnPoint, playerPosition));
  const movedTurnPoint = addPoints(turnPoint, vectorTowards(turnPoint, playerPosition, stepLength));
  if (distanceBetween(thrownFrom, movedTurnPoint) <= BIG_LEAF.reach) {
    return movedTurnPoint;
  }

  return addPoints(thrownFrom, vectorTowards(thrownFrom, movedTurnPoint, BIG_LEAF.reach));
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
