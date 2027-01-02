import React, { useId } from "react";
import { ProfilePicture } from "../design";
import { STICKER_CLASSES } from "../design/stickerClasses";
import { ScoreLine } from "../../types/gameScore";
import { useTranslation } from "react-i18next";

export type ScoreTableLocation = "sessionPodium" | "endScreen";

const CLASSES_BY_LOCATION: Record<ScoreTableLocation, { picture: string; ownLine: string }> = {
  sessionPodium: { picture: "h-10 w-10", ownLine: "" },
  // Sur un écran bas, les classements de fin de partie défilent : la ligne du joueur reste au bas de la zone visible.
  endScreen: { picture: "h-8 w-8", ownLine: "sticky bottom-0" },
};

interface ScoreTableProps {
  title: string;
  lines: ScoreLine[];
  location: ScoreTableLocation;
}

export const ScoreTable: React.FC<ScoreTableProps> = ({ title, lines, location }) => {
  const { t } = useTranslation();
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="rounded-sticker border-line border-ink bg-paper p-tight">
      <h3 id={titleId} className="text-center font-display text-heading">
        {title}
      </h3>
      <ol>
        {lines.map((line, index) => (
          <li
            // Les lignes sans place n'ont que leur position pour se distinguer.
            key={line.rank ?? `unranked-${index}`}
            aria-current={line.isMe ? "true" : undefined}
            className={`flex items-center justify-between gap-tight rounded-sticker px-tight py-tight ${line.isMe ? `bg-page font-bold ${CLASSES_BY_LOCATION[location].ownLine}` : ""}`}
          >
            {/* Un nom trop long est coupé, « (vous) » reste entier. */}
            <span className="flex min-w-0 items-center">
              {line.rank !== null && <span className="whitespace-pre">{`${line.rank}. `}</span>}
              <ProfilePicture accessoryIds={line.accessoryIds} className={`mr-tight ${CLASSES_BY_LOCATION[location].picture}`} />
              <span className="truncate">{line.name ?? t("game.scoreboard.namelessPlayer")}</span>
              {line.isMe && <span className="whitespace-pre">{t("game.scoreboard.ownLineMark")}</span>}
              {line.rank === null && <span className={`mx-tight shrink-0 text-note ${STICKER_CLASSES}`}>{t("game.scoreboard.cheaterTag")}</span>}
            </span>
            <span>{line.score}</span>
          </li>
        ))}
      </ol>
    </section>
  );
};
