import React, { useId } from "react";
import { PALETTE } from "./draw/pen";

// Le corps du pot, sous son bec : son niveau y monte et y descend.
const BODY = "M30 40H70Q94 44 94 68V126Q94 146 74 146H26Q6 146 6 126V68Q6 44 30 40Z";

// La fourchette à frites, debout sur l'étiquette du pot.
const FRY_FORK = "M46 124L43 98L40 74H47L49 92H51L53 74H60L57 98L54 124Z";

interface KetchupPotDrawingProps {
  /** Entre 0 et 1 : la part du pot qui est pleine. */
  level: number;
  /** L'arme qui tire du pot, `null` tant que la mascotte tire le ketchup. */
  weapon: "picAFrites" | null;
}

export const KetchupPotDrawing: React.FC<KetchupPotDrawingProps> = ({ level, weapon }) => {
  const bodyId = useId();

  return (
    <svg aria-hidden="true" viewBox="0 0 100 150" className="h-[var(--magazine-height)] w-auto stroke-ink" strokeWidth="5" strokeLinejoin="round">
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
      {weapon === "picAFrites" ? (
        <path data-testid="pot-label-fork" d={FRY_FORK} fill={PALETTE.cone} strokeWidth="3" transform="rotate(25 50 99)" />
      ) : (
        <>
          <circle cx="50" cy="103" r="11" fill={PALETTE.ketchup} strokeWidth="3" />
          <path d="M43 92l7 4l7 -4M50 96v-7" fill="none" stroke={PALETTE.leaf} strokeWidth="4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};
