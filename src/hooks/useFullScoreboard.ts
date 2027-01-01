import { useEffect, useState } from "react";
import { getFullScoreboard } from "../api/gameScores";
import { ScoreLine } from "../types/gameScore";

export type FullScoreboardRead = { state: "loading" } | { state: "failed" } | { state: "loaded"; scoreLines: ScoreLine[] };

/**
 * Reads the full scoreboard on mount. While the score is being sent, waits for the sending to end, so that the scoreboard
 * counts that score.
 */
export const useFullScoreboard = (isScoreSending: boolean): FullScoreboardRead => {
  const [fullScoreboardRead, setFullScoreboardRead] = useState<FullScoreboardRead>({ state: "loading" });

  useEffect(() => {
    if (isScoreSending) {
      return;
    }

    const fetchFullScoreboard = async () => {
      try {
        setFullScoreboardRead({ state: "loaded", scoreLines: await getFullScoreboard() });
      } catch (err) {
        console.error("Error while fetching the full scoreboard:", err);
        setFullScoreboardRead({ state: "failed" });
      }
    };

    fetchFullScoreboard();
  }, [isScoreSending]);

  return fullScoreboardRead;
};
