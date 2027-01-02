import type { ParseKeys } from "i18next";
import React from "react";
import { ScoreboardState } from "../../hooks/useGameScoreboard";
import { ScoreTable } from "./ScoreTable";
import { useTranslation } from "react-i18next";

const MESSAGE_KEYS = {
  sending: "game.scoreboard.sending",
  refused: "game.scoreboard.refused",
  unavailable: "game.scoreboard.unavailable",
} as const satisfies Record<string, ParseKeys>;

interface EndScoreboardProps {
  scoreboard: ScoreboardState;
  bestScore: number;
}

export const EndScoreboard: React.FC<EndScoreboardProps> = ({ scoreboard, bestScore }) => {
  const { t } = useTranslation();
  if (scoreboard.status === "sending") {
    return <p>{t(MESSAGE_KEYS.sending)}</p>;
  }

  if (scoreboard.status !== "shown") {
    return (
      <div>
        <p>{t("game.scoreboard.bestScore", { score: bestScore })}</p>
        <p>{t(MESSAGE_KEYS[scoreboard.status])}</p>
      </div>
    );
  }

  const { session, allTime } = scoreboard.scoreboards;

  return (
    <div className={`grid items-start gap-tight text-left ${session ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
      {session && <ScoreTable title={t("game.scoreboard.sessionTitle")} lines={session} location="endScreen" />}
      <ScoreTable title={t("game.scoreboard.allTimeTitle")} lines={allTime} location="endScreen" />
    </div>
  );
};
