import { PLAYER, SPRINT } from "./config";
import { moveWithinMap, vectorTowards } from "./geometry";
import { GameState, StepResult, TickInput } from "./state";
import { sprintRunTicks } from "./upgrades";

export const movePlayer = (state: GameState, { move, isSprintKeyHeld }: TickInput): StepResult => {
  const { player } = state;
  const isMoving = move.x !== 0 || move.y !== 0;
  const isRunning = isSprintKeyHeld && isMoving && player.sprintGauge > 0;
  const speed = isRunning ? PLAYER.speed * SPRINT.speedFactor : PLAYER.speed;
  const offset = vectorTowards({ x: 0, y: 0 }, move, speed);
  const position = moveWithinMap({ position: player.position, radius: PLAYER.radius }, offset);
  const lastStep = { x: position.x - player.position.x, y: position.y - player.position.y };
  const runTicks = sprintRunTicks(state.upgrades.sprint);
  const sprintGauge = nextSprintGauge(player.sprintGauge, { isRunning, isSprintKeyHeld, runTicks });

  return { state: { ...state, player: { ...player, position, lastStep, sprintGauge } }, events: [] };
};

// La jauge ne se remplit que la touche relâchée. Un tick de course retire de quoi la vider en `runTicks`.
const nextSprintGauge = (
  gauge: number,
  { isRunning, isSprintKeyHeld, runTicks }: { isRunning: boolean; isSprintKeyHeld: boolean; runTicks: number },
): number => {
  if (isRunning) {
    return Math.max(0, gauge - SPRINT.refillTicks / runTicks);
  }

  return isSprintKeyHeld ? gauge : Math.min(SPRINT.refillTicks, gauge + 1);
};
