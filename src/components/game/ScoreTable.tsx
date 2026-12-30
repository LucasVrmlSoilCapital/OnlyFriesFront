import React, { useId } from "react";
import { ProfilePicture } from "../design";
import { ScoreLine } from "../../types/gameScore";

const NAMELESS_PLAYER = "Anonyme";

export type ScoreTableLocation = "sessionPodium" | "endScreen";

const PICTURE_CLASSES_BY_LOCATION: Record<ScoreTableLocation, string> = {
  sessionPodium: "h-10 w-10",
  endScreen: "h-6 w-6",
};

interface ScoreTableProps {
  title: string;
  lines: ScoreLine[];
  location: ScoreTableLocation;
}

export const ScoreTable: React.FC<ScoreTableProps> = ({ title, lines, location }) => {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="rounded-sticker border-line border-ink bg-paper p-tight">
      <h3 id={titleId} className="text-center font-display text-heading">
        {title}
      </h3>
      {/* Sans cet écart, les images de deux lignes se touchent. */}
      <ol className="space-y-[4px]">
        {lines.map((line) => (
          <li
            key={line.rank}
            aria-current={line.isMe ? "true" : undefined}
            className={`flex items-center justify-between gap-tight rounded-sticker px-tight ${line.isMe ? "bg-page font-bold" : ""}`}
          >
            {/* Un nom trop long est coupé, « (vous) » reste entier. */}
            <span className="flex min-w-0 items-center">
              <span className="whitespace-pre">{`${line.rank}. `}</span>
              <ProfilePicture accessoryIds={line.accessoryIds} className={`mr-tight ${PICTURE_CLASSES_BY_LOCATION[location]}`} />
              <span className="truncate">{line.name ?? NAMELESS_PLAYER}</span>
              {line.isMe && <span className="whitespace-pre"> (vous)</span>}
            </span>
            <span>{line.score}</span>
          </li>
        ))}
      </ol>
    </section>
  );
};
