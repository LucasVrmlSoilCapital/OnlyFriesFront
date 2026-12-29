import React, { useId } from "react";
import { ScoreLine } from "../../types/gameScore";

const NAMELESS_PLAYER = "Anonyme";

export const ScoreTable: React.FC<{ title: string; lines: ScoreLine[] }> = ({ title, lines }) => {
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
