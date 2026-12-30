import React, { useId } from "react";
import { KETCHUP } from "../../game";
import { PALETTE } from "./draw/pen";
import { GameStats } from "./stats";

// Le corps du pot, sous son bec : son niveau y monte et y descend.
const BODY = "M30 40H70Q94 44 94 68V126Q94 146 74 146H26Q6 146 6 126V68Q6 44 30 40Z";

/** Le ketchup qui reste, en grand pot au coin de la place : les jauges de l'en-tête sont trop discrètes pour lui. */
export const KetchupPot: React.FC<Pick<GameStats, "shotsLeft" | "reloadPercent">> = ({ shotsLeft, reloadPercent }) => {
  const bodyId = useId();
  const isReloading = reloadPercent !== null;
  // Le rechargement remplit le pot à partir de ce qu'il restait.
  const shotsShown = isReloading ? shotsLeft + ((KETCHUP.potSize - shotsLeft) * reloadPercent) / 100 : shotsLeft;
  const level = shotsShown / KETCHUP.potSize;

  return (
    <div data-testid="ketchup-pot" className="pointer-events-none absolute bottom-tight right-tight flex items-end gap-tight font-display">
      {/* Le niveau dit déjà le nombre de tirs à un lecteur d'écran. */}
      <p aria-hidden="true" className="rounded-sticker border-line border-ink bg-paper px-inside text-title shadow-hard-sm">
        {isReloading ? "Recharge…" : shotsLeft}
      </p>
      <span
        role="meter"
        aria-label="Ketchup"
        aria-valuemin={0}
        aria-valuemax={KETCHUP.potSize}
        aria-valuenow={shotsLeft}
        aria-valuetext={isReloading ? "Recharge en cours" : undefined}
        className="block"
      >
        <svg aria-hidden="true" viewBox="0 0 100 150" className="h-[clamp(6rem,18vh,16rem)] w-auto stroke-ink" strokeWidth="5" strokeLinejoin="round">
          <clipPath id={bodyId}>
            <path d={BODY} />
          </clipPath>
          <path d="M42 22L47 3H53L58 22Z" fill={PALETTE.block} />
          <rect x="31" y="20" width="38" height="21" rx="5" fill={PALETTE.block} />
          <path d={BODY} fill={PALETTE.paper} />
          <g clipPath={`url(#${bodyId})`} stroke="none">
            <rect
              data-testid="ketchup-level"
              x="0"
              y="40"
              width="100"
              height="106"
              fill={PALETTE.ketchup}
              className="origin-bottom transition-transform [transform-box:fill-box]"
              style={{ transform: `scaleY(${level})` }}
            />
          </g>
          <path d={BODY} fill="none" />
          <circle cx="50" cy="100" r="21" fill={PALETTE.block} />
          <circle cx="50" cy="103" r="11" fill={PALETTE.ketchup} strokeWidth="3" />
          <path d="M43 92l7 4l7 -4M50 96v-7" fill="none" stroke={PALETTE.leaf} strokeWidth="4" strokeLinecap="round" />
        </svg>
      </span>
    </div>
  );
};
