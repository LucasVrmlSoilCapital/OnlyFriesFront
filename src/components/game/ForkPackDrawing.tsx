import React from "react";
import { fryForkPath } from "./draw/fryFork";
import { PALETTE } from "./draw/pen";

const FRY_FORK = fryForkPath({ length: 120, width: 15 });
// L'angle de chaque fourchette du paquet plein, en degrés, du milieu vers les bords : quand le paquet se vide, les
// fourchettes du bord partent les premières.
const FORK_ANGLES = [-3.5, 3.5, -10.5, 10.5, -17.5, 17.5];
// Le papier, ouvert en haut, d'où les fourchettes dépassent, et sa bande imprimée.
const SLEEVE = "M14 78Q50 94 86 78L78 146H22Z";
const SLEEVE_BAND = "M18 108Q50 118 82 108L80 128Q50 138 20 128Z";

interface ForkPackDrawingProps {
  /** Entre 0 et 1 : la part du paquet qui est pleine. */
  level: number;
}

export const ForkPackDrawing: React.FC<ForkPackDrawingProps> = ({ level }) => {
  // Tant qu'il reste un tir, une fourchette dépasse.
  const forkCount = Math.ceil(level * FORK_ANGLES.length);

  return (
    <svg aria-hidden="true" viewBox="0 0 100 150" className="h-[var(--magazine-height)] w-auto stroke-ink" strokeWidth="5" strokeLinejoin="round">
      {FORK_ANGLES.slice(0, forkCount).map((angle) => (
        <path
          key={angle}
          data-testid="fork-in-pack"
          d={FRY_FORK}
          fill={PALETTE.paleWood}
          strokeWidth="3"
          transform={`rotate(${angle} 50 150) translate(50 66) rotate(-90)`}
        />
      ))}
      <path d={SLEEVE} fill={PALETTE.paper} />
      <path d={SLEEVE_BAND} fill={PALETTE.fry} strokeWidth="3" />
    </svg>
  );
};
