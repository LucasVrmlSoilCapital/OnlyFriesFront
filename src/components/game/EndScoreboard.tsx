import React, { useId } from "react";
import { ScoreboardState } from "../../hooks/useGameScoreboard";
import { ScoreLine } from "../../types/gameScore";

const MESSAGES = {
  sending: "Envoi du score…",
  refused: "Le serveur a refusé ce score : il n'entre pas au classement.",
  unavailable: "Le classement n'est pas disponible pour le moment.",
};

const NAMELESS_PLAYER = "Anonyme";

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
    <div className="grid grid-cols-2 items-start gap-tight text-left">
      <ScoreTable title="Cette session" lines={session} />
      <ScoreTable title="Depuis toujours" lines={allTime} />
    </div>
  );
};

const ScoreTable: React.FC<{ title: string; lines: ScoreLine[] }> = ({ title, lines }) => {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="rounded-sticker border-line border-ink bg-paper p-tight">
      <h3 id={titleId} className="text-center font-display text-heading">
        {title}
      </h3>
      <ol>
        {lines.map((line) => (
          <li
            key={line.rank}
            aria-current={line.isMe ? "true" : undefined}
            className={`flex justify-between gap-tight rounded-sticker px-tight ${line.isMe ? "bg-page font-bold" : ""}`}
          >
            {/* Un nom trop long est coupé, « (vous) » reste entier. */}
            <span className="flex min-w-0">
              <span className="truncate">{`${line.rank}. ${line.name ?? NAMELESS_PLAYER}`}</span>
              {line.isMe && <span className="whitespace-pre"> (vous)</span>}
            </span>
            <span>{line.score}</span>
          </li>
        ))}
      </ol>
    </section>
  );
};
