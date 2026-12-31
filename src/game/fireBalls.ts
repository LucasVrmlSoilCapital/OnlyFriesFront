import { ENEMIES, FIRE_BALL } from "./config";
import { burstShotsFrom } from "./shotBurst";
import { Enemy, EnemyShot, GameEvent, GameState, Point, StepResult } from "./state";

/** Un piment lance ses boules de feu tout autour de lui au dernier tick de sa charge. */
export const throwFireBalls = (state: GameState): StepResult => {
  const throwers = state.enemies.filter(isEndingFireDash);
  const balls = throwers.flatMap(({ position }) => fireBallsFrom(position)).map((ball, index) => ({ id: state.nextId + index, ...ball }));

  const events: GameEvent[] = throwers.map(({ position }) => ({ type: "fireBallsThrown", position }));

  return { state: { ...state, nextId: state.nextId + balls.length, enemyShots: [...state.enemyShots, ...balls] }, events };
};

const isEndingFireDash = ({ kind, dash }: Enemy): boolean => {
  const { power } = ENEMIES[kind];

  return power?.type === "dash" && power.leavesFire === true && dash?.phase === "dashing" && dash.ticksLeft === 1;
};

const fireBallsFrom = (position: Point): Omit<EnemyShot, "id">[] =>
  burstShotsFrom("fireBall", position, FIRE_BALL.directions).map((ball) => ({ ...ball, thrownFrom: position }));
