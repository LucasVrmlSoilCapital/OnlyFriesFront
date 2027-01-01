import { useEffect, useState } from "react";
import { getFullScoreboard } from "../api/gameScores";
import { ScoreLine } from "../types/gameScore";

export type FullScoreboardRead = { state: "loading" } | { state: "failed" } | { state: "loaded"; scoreLines: ScoreLine[] };

/**
 * Lit le classement complet au montage. Si le score est en cours d'envoi, attend la fin de l'envoi, pour que le classement
 * compte ce score.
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
        console.error("Erreur lors de la récupération du classement complet:", err);
        setFullScoreboardRead({ state: "failed" });
      }
    };

    fetchFullScoreboard();
  }, [isScoreSending]);

  return fullScoreboardRead;
};
