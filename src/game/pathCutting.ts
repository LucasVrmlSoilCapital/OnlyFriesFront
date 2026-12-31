import { PATH_CUTTING } from "./config";
import { distanceBetween } from "./geometry";
import { positionAfter } from "./player";
import { Enemy, GameState, Player, Point } from "./state";

/** Vrai pour le coureur sur deux qui coupe la route de la mascotte, toute sa vie. */
export const isPathCutter = ({ id, kind }: Enemy): boolean =>
  PATH_CUTTING.runnerKinds.includes(kind) && id % PATH_CUTTING.oneRunnerIn === 0;

/** La place où un coureur à cette vitesse va couper la route de la mascotte, `null` pour un ennemi qui marche comme d'habitude. */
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

// La première place de la mascotte à venir où le coureur peut être à temps, la plus lointaine quand il ne la rattrape pas.
const firstPlaceReached = (runnerPosition: Point, runnerSpeed: number, player: Player): Point => {
  for (let ticks = 1; ticks < PATH_CUTTING.longestLeadTicks; ticks++) {
    const place = positionAfter(player, ticks);
    if (distanceBetween(runnerPosition, place) <= runnerSpeed * ticks) {
      return place;
    }
  }

  return positionAfter(player, PATH_CUTTING.longestLeadTicks);
};
