import { useEffect, useState } from "react";
import { getSessionPodium } from "../api/gameScores";
import { ScoreLine } from "../types/gameScore";

export const useSessionPodium = (sessionCode: string): ScoreLine[] => {
  const [podium, setPodium] = useState<ScoreLine[]>([]);

  useEffect(() => {
    const fetchPodium = async () => {
      try {
        setPodium(await getSessionPodium(sessionCode));
      } catch (err) {
        // Le podium n'est qu'un plus : sans lui, le bloc propose quand même de jouer.
        console.error("Erreur lors de la récupération du podium:", err);
      }
    };

    fetchPodium();
  }, [sessionCode]);

  return podium;
};
