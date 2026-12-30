import { ENEMIES, WAVES } from "./config";
import { DuoTurn, Enemy, GameState, StepResult } from "./state";

/** Vrai quand ce légume peut commencer une attaque : dans un duo, un boss attend son tour. */
export const mayStartAttack = (duoTurn: DuoTurn | null, enemy: Enemy): boolean => {
  if (duoTurn === null || !ENEMIES[enemy.kind].isBoss) {
    return true;
  }

  // Quand l'attente est finie, l'autre boss peut attaquer en premier.
  return duoTurn.ticksLeft === 0 && duoTurn.lastAttackerId !== enemy.id;
};

/** Le tour du duo après que ce légume a commencé une attaque qui dure `attackTicks`. */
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
