import React from "react";
import { useSessionPodium } from "../../hooks/useSessionPodium";
import { ScoreTable } from "./ScoreTable";

export const SessionPodium: React.FC<{ sessionCode: string }> = ({ sessionCode }) => {
  const podium = useSessionPodium(sessionCode);

  if (podium.length === 0) {
    return null;
  }

  return <ScoreTable title="Podium de la session" lines={podium} />;
};
