import React from "react";
import { PALETTE } from "./draw/pen";
import { upgradeName } from "./upgradeTexts";
import { useTranslation } from "react-i18next";

/**
 * La fricadelle de la mascotte, au coin de la place, là où était le pot. Debout comme le pot, elle dépasse de la liste des
 * améliorations.
 */
export const HeldFricadelle: React.FC = () => {
  // The name comes from upgradeName: this renders the drawing again when the language changes.
  useTranslation();

  return (
    <svg
      role="img"
      aria-label={upgradeName("fricadelle", 1)}
      viewBox="0 0 90 140"
      className="pointer-events-none absolute bottom-between right-between h-[clamp(5rem,15vh,13rem)] w-auto stroke-ink"
      strokeWidth="5"
      strokeLinecap="round"
    >
      <g transform="rotate(-65 45 70)">
        <rect x="-13" y="49" width="116" height="42" rx="21" fill={PALETTE.meat} />
        <path d="M15 55L27 83M41 53L53 85M67 55L79 83" />
        <path d="M9 60Q45 54 79 60" fill="none" stroke={PALETTE.wood} />
      </g>
    </svg>
  );
};
