import React from "react";
import { useSessionPodium } from "../../hooks/useSessionPodium";
import { ScoreTable } from "./ScoreTable";
import { useTranslation } from "react-i18next";

interface SessionPodiumProps {
  sessionCode: string;
  isGameOpen: boolean;
}

export const SessionPodium: React.FC<SessionPodiumProps> = ({ sessionCode, isGameOpen }) => {
  const { t } = useTranslation();
  const podium = useSessionPodium(sessionCode, isGameOpen);

  if (podium.length === 0) {
    return null;
  }

  return <ScoreTable title={t("game.scoreboard.podiumTitle")} lines={podium} location="sessionPodium" />;
};
