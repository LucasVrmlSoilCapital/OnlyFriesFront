import { PLAYER, SPRINT } from "./config";
import { moveWithinMap, vectorTowards } from "./geometry";
import { GameState, StepResult, TickInput } from "./state";

export const movePlayer = (state: GameState, { move, isSprintKeyHeld }: TickInput): StepResult => {
  const { player } = state;
  const isMoving = move.x !== 0 || move.y !== 0;
  const isRunning = isSprintKeyHeld && isMoving && player.sprintGauge > 0;
  const speed = isRunning ? PLAYER.speed * SPRINT.speedFactor : PLAYER.speed;
  const offset = vectorTowards({ x: 0, y: 0 }, move, speed);
  const position = moveWithinMap({ position: player.position, radius: PLAYER.radius }, offset);
  const sprintGauge = nextSprintGauge(player.sprintGauge, { isRunning, isSprintKeyHeld });

  return { state: { ...state, player: { ...player, position, sprintGauge } }, events: [] };
};

// La jauge ne se remplit que la touche relâchée. Un tick de course retire de quoi la vider en `runTicks`.
const nextSprintGauge = (gauge: number, { isRunning, isSprintKeyHeld }: { isRunning: boolean; isSprintKeyHeld: boolean }): number => {
  if (isRunning) {
    return Math.max(0, gauge - SPRINT.refillTicks / SPRINT.runTicks);
  }

  return isSprintKeyHeld ? gauge : Math.min(SPRINT.refillTicks, gauge + 1);
};
