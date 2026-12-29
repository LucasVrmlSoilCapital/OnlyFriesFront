import { ScoreboardState } from "../../hooks/useGameScoreboard";

const BEST_SCORE_KEY = "onlyfries.game.bestScore";

export interface GameResult {
  score: number;
  bestScore: number;
  isRecord: boolean;
}

/** Garde le meilleur score dans ce navigateur et dit si ce score le bat. */
export const saveBestScore = (score: number): GameResult => {
  const previousBest = Number(localStorage.getItem(BEST_SCORE_KEY) ?? 0);
  const isRecord = score > previousBest;
  if (isRecord) {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  }

  return { score, bestScore: isRecord ? score : previousBest, isRecord };
};

/**
 * Dit si ce score est un record : il bat le meilleur score de ce navigateur, et aucun score du joueur dans le classement
 * de toujours, qui garde aussi les parties jouées dans un autre navigateur, ne le dépasse. Un score refusé n'est
 * jamais un record.
 */
export const beatsPlayerBest = ({ score, isRecord }: GameResult, scoreboard: ScoreboardState): boolean => {
  // Le badge attend la réponse : il ne doit pas apparaître puis disparaître.
  if (scoreboard.status === "sending" || scoreboard.status === "refused") {
    return false;
  }

  if (scoreboard.status !== "shown") {
    return isRecord;
  }

  const myBestLine = scoreboard.scoreboards.allTime.find((line) => line.isMe);
  const isUnderMyAllTimeBest = myBestLine !== undefined && myBestLine.score > score;

  return isRecord && !isUnderMyAllTimeBest;
};
