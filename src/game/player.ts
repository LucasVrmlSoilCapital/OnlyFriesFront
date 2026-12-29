import { PLAYER } from "./config";
import { moveWithinMap, vectorTowards } from "./geometry";
import { GameState, StepResult, TickInput } from "./state";

export const movePlayer = (state: GameState, { move }: TickInput): StepResult => {
  const { player } = state;
  const offset = vectorTowards({ x: 0, y: 0 }, move, PLAYER.speed);
  const position = moveWithinMap({ position: player.position, radius: PLAYER.radius }, offset);

  return { state: { ...state, player: { ...player, position } }, events: [] };
};
