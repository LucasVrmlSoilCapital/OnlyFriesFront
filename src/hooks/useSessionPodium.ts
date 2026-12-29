import { useEffect, useState } from "react";
import { getSessionPodium } from "../api/gameScores";
import { ScoreLine } from "../types/gameScore";

/** Le podium est relu à chaque fermeture du jeu : la partie jouée a pu le changer. */
export const useSessionPodium = (sessionCode: string, isGameOpen: boolean): ScoreLine[] => {
  const [podium, setPodium] = useState<ScoreLine[]>([]);

  useEffect(() => {
    if (isGameOpen) {
      return;
    }

    const fetchPodium = async () => {
      try {
        setPodium(await getSessionPodium(sessionCode));
      } catch (err) {
        // Le podium n'est qu'un plus : sans lui, le bloc propose quand même de jouer.
        console.error("Erreur lors de la récupération du podium:", err);
      }
    };

    fetchPodium();
  }, [sessionCode, isGameOpen]);

  return podium;
};
