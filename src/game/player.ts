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

/** La place de la mascotte dans `ticks`, si elle continue comme au dernier tick, sans sortir de la carte. */
export const positionAfter = ({ position, lastStep }: Player, ticks: number): Point => {
  const pointAhead = { x: position.x + lastStep.x * ticks, y: position.y + lastStep.y * ticks };

  return keepInsideMap(pointAhead, PLAYER.radius);
};

// La jauge ne se remplit que la touche relâchée. Un tick de course retire de quoi la vider en `runTicks`, un tick de
// repos ajoute de quoi la remplir en `refillTicks`.
const nextSprintGauge = (
  gauge: number,
  { isRunning, isSprintKeyHeld, runTicks, refillTicks }: { isRunning: boolean; isSprintKeyHeld: boolean; runTicks: number; refillTicks: number },
): number => {
  if (isRunning) {
    return Math.max(0, gauge - SPRINT.refillTicks / runTicks);
  }

  return isSprintKeyHeld ? gauge : Math.min(SPRINT.refillTicks, gauge + SPRINT.refillTicks / refillTicks);
};
