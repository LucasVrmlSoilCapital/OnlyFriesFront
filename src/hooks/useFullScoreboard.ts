import { useEffect, useState } from "react";
import { getFullScoreboard } from "../api/gameScores";
import { ScoreLine } from "../types/gameScore";

/** `null` tant que le serveur n'a pas donné le classement. */
export const useFullScoreboard = (): ScoreLine[] | null => {
  const [scoreLines, setScoreLines] = useState<ScoreLine[] | null>(null);

  useEffect(() => {
    const fetchFullScoreboard = async () => {
      try {
        setScoreLines(await getFullScoreboard());
      } catch (err) {
        // Le classement complet n'est qu'un plus : sans lui, l'écran de fin garde ses classements.
        console.error("Erreur lors de la récupération du classement complet:", err);
      }
    };

    fetchFullScoreboard();
  }, []);

  return scoreLines;
};
