import { useEffect, useState } from "react";
import { getSessionPodium } from "../api/gameScores";
import { ScoreLine } from "../types/gameScore";

export const useSessionPodium = (sessionCode: string): ScoreLine[] => {
  const [podium, setPodium] = useState<ScoreLine[]>([]);

  useEffect(() => {
    getSessionPodium(sessionCode).then(setPodium);
  }, [sessionCode]);

  return podium;
};
