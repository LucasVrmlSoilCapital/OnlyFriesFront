import React from "react";
import { boostDurationTicks, BoostKind, TICKS_PER_SECOND } from "../../game";
import { PALETTE } from "./draw/pen";
import { ActiveBoost } from "./stats";

const BOOST_BADGES: Record<BoostKind, { label: string; color: string }> = {
  mayo: { label: "Mayonnaise : légumes ralentis", color: PALETTE.mayo },
  samurai: { label: "Samouraï : tir en rafale", color: PALETTE.samurai },
};

/** Les sauces à l'œuvre, avec le temps qu'il leur reste. */
export const GameBoosts: React.FC<{ boosts: ActiveBoost[]; doubleSauceLevel: number }> = ({ boosts, doubleSauceLevel }) => (
  <ul className="pointer-events-none absolute left-between top-between flex flex-col items-start gap-tight">
    {boosts.map(({ kind, secondsLeft }) => {
      const { label, color } = BOOST_BADGES[kind];
      const shareLeft = (secondsLeft * TICKS_PER_SECOND) / boostDurationTicks(kind, doubleSauceLevel);

      return (
        <li
          key={kind}
          data-testid="game-boost"
          className="overflow-hidden rounded-sticker border-line border-ink bg-paper font-display shadow-hard-sm"
        >
          <p className="flex items-center gap-tight px-inside py-tight">
            <span aria-hidden="true" className="h-4 w-4 rounded-full border-line border-ink" style={{ backgroundColor: color }} />
            <span>{label}</span>{" "}
            <span className="text-heading">{`${secondsLeft} s`}</span>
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
