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
