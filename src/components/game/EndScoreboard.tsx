import React from "react";
import { ScoreboardState } from "../../hooks/useGameScoreboard";
import { ScoreTable } from "./ScoreTable";

const MESSAGES = {
  sending: "Envoi du score…",
  refused: "Le serveur a refusé ce score : il n'entre pas au classement.",
  unavailable: "Le classement n'est pas disponible pour le moment.",
};

interface EndScoreboardProps {
  scoreboard: ScoreboardState;
  bestScore: number;
}

export const EndScoreboard: React.FC<EndScoreboardProps> = ({ scoreboard, bestScore }) => {
  if (scoreboard.status === "sending") {
    return <p>{MESSAGES.sending}</p>;
  }

  if (scoreboard.status !== "shown") {
    return (
      <div>
        <p>{`Meilleur score : ${bestScore}`}</p>
        <p>{MESSAGES[scoreboard.status]}</p>
      </div>
    );
  }

  const { session, allTime } = scoreboard.scoreboards;

  return (
    <div className={`grid items-start gap-tight text-left ${session ? "grid-cols-2" : "grid-cols-1"}`}>
      {session && <ScoreTable title="Cette session" lines={session} location="endScreen" />}
      <ScoreTable title="Depuis toujours" lines={allTime} location="endScreen" />
    </div>
  );
};
