import { PLAYER, SPRINT } from "./config";
import { keepInsideMap, moveWithinMap, vectorTowards } from "./geometry";
import { GameState, Player, Point, StepResult, TickInput } from "./state";
import { sprintRefillTicks, sprintRunTicks } from "./upgrades";

export const movePlayer = (state: GameState, { move, isSprintKeyHeld }: TickInput): StepResult => {
  const { player } = state;
  const isMoving = move.x !== 0 || move.y !== 0;
  const isRunning = isSprintKeyHeld && isMoving && player.sprintGauge > 0;
  const speed = isRunning ? PLAYER.speed * SPRINT.speedFactor : PLAYER.speed;
  const offset = vectorTowards({ x: 0, y: 0 }, move, speed);
  const position = moveWithinMap({ position: player.position, radius: PLAYER.radius }, offset);
  const lastStep = { x: position.x - player.position.x, y: position.y - player.position.y };
  const runTicks = sprintRunTicks(state.upgrades.sprint);
  const refillTicks = sprintRefillTicks(state.upgrades.piliPili);
  const sprintGauge = nextSprintGauge(player.sprintGauge, { isRunning, isSprintKeyHeld, runTicks, refillTicks });

  return { state: { ...state, player: { ...player, position, lastStep, isSprinting: isRunning, sprintGauge } }, events: [] };
};

/** The mascot's position in `ticks`, if she carries on as in the last tick, without leaving the map. */
export const positionAfter = ({ position, lastStep }: Player, ticks: number): Point => {
  const pointAhead = { x: position.x + lastStep.x * ticks, y: position.y + lastStep.y * ticks };

  return keepInsideMap(pointAhead, PLAYER.radius);
};

// The gauge only refills with the key released. A tick of sprint takes what empties it in `runTicks`, a tick of rest
// adds what fills it in `refillTicks`.
const nextSprintGauge = (
  gauge: number,
  { isRunning, isSprintKeyHeld, runTicks, refillTicks }: { isRunning: boolean; isSprintKeyHeld: boolean; runTicks: number; refillTicks: number },
): number => {
  if (isRunning) {
    return Math.max(0, gauge - SPRINT.refillTicks / runTicks);
  }

  return isSprintKeyHeld ? gauge : Math.min(SPRINT.refillTicks, gauge + SPRINT.refillTicks / refillTicks);
};
