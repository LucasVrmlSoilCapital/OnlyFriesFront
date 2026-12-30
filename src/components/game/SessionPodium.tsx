import React from "react";
import { useSessionPodium } from "../../hooks/useSessionPodium";
import { ScoreTable } from "./ScoreTable";

interface SessionPodiumProps {
  sessionCode: string;
  isGameOpen: boolean;
}

export const SessionPodium: React.FC<SessionPodiumProps> = ({ sessionCode, isGameOpen }) => {
  const podium = useSessionPodium(sessionCode, isGameOpen);

  if (podium.length === 0) {
    return null;
  }

  return <ScoreTable title="Podium de la session" lines={podium} location="sessionPodium" />;
};
