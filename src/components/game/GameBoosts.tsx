import React from "react";
import { boostDurationTicks, BoostKind, TICKS_PER_SECOND } from "../../game";
import { PALETTE } from "./draw/pen";
import { ActiveBoost } from "./stats";
import { useTranslation } from "react-i18next";
import type { ParseKeys } from "i18next";

const BOOST_BADGES: Record<BoostKind, { labelKey: ParseKeys; color: string }> = {
  mayo: { labelKey: "game.boosts.mayo", color: PALETTE.mayo },
  samurai: { labelKey: "game.boosts.samurai", color: PALETTE.samurai },
};

/** Les sauces à l'œuvre, avec le temps qu'il leur reste. */
export const GameBoosts: React.FC<{ boosts: ActiveBoost[]; doubleSauceLevel: number }> = ({ boosts, doubleSauceLevel }) => {
  const { t } = useTranslation();

  return (
    <ul className="pointer-events-none absolute left-between top-between flex flex-col items-start gap-tight">
      {boosts.map(({ kind, secondsLeft }) => {
        const { labelKey, color } = BOOST_BADGES[kind];
        const shareLeft = (secondsLeft * TICKS_PER_SECOND) / boostDurationTicks(kind, doubleSauceLevel);

        return (
          <li
            key={kind}
            data-testid="game-boost"
            className="overflow-hidden rounded-sticker border-line border-ink bg-paper font-display shadow-hard-sm"
          >
            <p className="flex items-center gap-tight px-inside py-tight">
              <span aria-hidden="true" className="h-4 w-4 rounded-full border-line border-ink" style={{ backgroundColor: color }} />
              <span>{t(labelKey)}</span>{" "}
              <span className="text-heading">{t("game.boosts.secondsLeft", { seconds: secondsLeft })}</span>
            </p>
            <span
              aria-hidden="true"
              className="block h-1.5 transition-[width] duration-1000 ease-linear"
              style={{ width: `${100 * shareLeft}%`, backgroundColor: color }}
            />
          </li>
        );
      })}
    </ul>
  );
};
