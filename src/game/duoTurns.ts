import { ENEMIES, WAVES } from "./config";
import { DuoTurn, Enemy, GameState, StepResult } from "./state";

/** True when this vegetable can start an attack: in a duo, a boss waits for its turn. */
export const mayStartAttack = (duoTurn: DuoTurn | null, enemy: Enemy): boolean => {
  if (duoTurn === null || !ENEMIES[enemy.kind].isBoss) {
    return true;
  }

  // When the wait is over, the other boss can attack first.
  return duoTurn.ticksLeft === 0 && duoTurn.lastAttackerId !== enemy.id;
};

/** The duo's turn after this vegetable started an attack that lasts `attackTicks`. */
export const duoTurnAfterAttack = (duoTurn: DuoTurn | null, enemies: Enemy[], attacker: Enemy, attackTicks: number): DuoTurn | null => {
  if (!ENEMIES[attacker.kind].isBoss || !isDuo(enemies)) {
    return duoTurn;
  }

  return { lastAttackerId: attacker.id, ticksLeft: attackTicks + WAVES.boss.duoAttackGapTicks };
};

export const advanceDuoTurn = (state: GameState): StepResult => {
  const { duoTurn, enemies } = state;
  if (duoTurn === null) {
    return { state, events: [] };
  }

  const isOver = duoTurn.ticksLeft === 0 || !isDuo(enemies);
  const nextTurn = isOver ? null : { ...duoTurn, ticksLeft: duoTurn.ticksLeft - 1 };

  return { state: { ...state, duoTurn: nextTurn }, events: [] };
};

const isDuo = (enemies: Enemy[]): boolean => enemies.filter(({ kind }) => ENEMIES[kind].isBoss).length > 1;
