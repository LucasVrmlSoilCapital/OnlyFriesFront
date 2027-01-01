import { useEffect, useState } from "react";
import { getSessionPodium } from "../api/gameScores";
import { ScoreLine } from "../types/gameScore";

/** The podium is read again each time the game closes: the game played may have changed it. */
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
        // The podium is only a bonus: without it, the block still offers to play.
        console.error("Error while fetching the podium:", err);
      }
    };

    fetchPodium();
  }, [sessionCode, isGameOpen]);

  return podium;
};
