import { ScoreboardState } from "../../hooks/useGameScoreboard";

const BEST_SCORE_KEY = "onlyfries.game.bestScore";

export interface GameResult {
  score: number;
  bestScore: number;
  isRecord: boolean;
}

/** Keeps the best score in this browser and says whether this score beats it. */
export const saveBestScore = (score: number): GameResult => {
  const previousBest = Number(localStorage.getItem(BEST_SCORE_KEY) ?? 0);
  const isRecord = score > previousBest;
  if (isRecord) {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  }

  return { score, bestScore: isRecord ? score : previousBest, isRecord };
};

/**
 * Says whether this score is a record: it beats this browser's best score, and no score of the player in the all-time
 * scoreboard, which also keeps the games played in another browser, exceeds it. A refused score is
 * never a record.
 */
export const beatsPlayerBest = ({ score, isRecord }: GameResult, scoreboard: ScoreboardState): boolean => {
  // The badge waits for the answer: it must not appear and then disappear.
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
