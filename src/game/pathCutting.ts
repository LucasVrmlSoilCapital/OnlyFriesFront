import { PATH_CUTTING } from "./config";
import { distanceBetween } from "./geometry";
import { positionAfter } from "./player";
import { Enemy, GameState, Player, Point } from "./state";

/** True for the one runner in two that cuts off the mascot's path, all its life. */
export const isPathCutter = ({ id, kind }: Enemy): boolean =>
  PATH_CUTTING.runnerKinds.includes(kind) && id % PATH_CUTTING.oneRunnerIn === 0;

/** Where a runner at this speed goes to cut off the mascot's path, `null` for an enemy that walks as usual. */
export const cutPointOf = (enemy: Enemy, state: GameState, speed: number): Point | null => {
  if (!isCuttingPath(enemy, state)) {
    return null;
  }

  return firstPlaceReached(enemy.position, speed, state.player);
};

const isCuttingPath = (enemy: Enemy, { waveNumber, player }: GameState): boolean => {
  const isFarFromPlayer = distanceBetween(enemy.position, player.position) > PATH_CUTTING.straightWalkRange;

  return waveNumber >= PATH_CUTTING.firstWave && isPathCutter(enemy) && isFarFromPlayer;
};

// The first coming position of the mascot where the runner can be in time, the farthest one when it does not catch up
// with her.
const firstPlaceReached = (runnerPosition: Point, runnerSpeed: number, player: Player): Point => {
  for (let ticks = 1; ticks < PATH_CUTTING.longestLeadTicks; ticks++) {
    const place = positionAfter(player, ticks);
    if (distanceBetween(runnerPosition, place) <= runnerSpeed * ticks) {
      return place;
    }
  }

  return positionAfter(player, PATH_CUTTING.longestLeadTicks);
};
