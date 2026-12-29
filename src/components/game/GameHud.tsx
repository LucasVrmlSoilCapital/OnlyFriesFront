import React from "react";
import { VITAMINS } from "../../game";
import { PALETTE } from "./draw/pen";

export interface GameStats {
  vitamins: number;
  score: number;
  wave: number;
  burgers: number;
}

export const GameHud: React.FC<GameStats> = ({ vitamins, score, wave, burgers }) => (
  <div className="flex flex-wrap items-center gap-between font-display">
    <div className="flex items-center gap-tight">
      <span>Vitamines</span>
      <span
        role="meter"
        aria-label="Vitamines"
        aria-valuemin={0}
        aria-valuemax={VITAMINS.full}
        aria-valuenow={vitamins}
        className="block h-5 w-56 overflow-hidden rounded-full border-line border-ink bg-paper"
      >
        <span className="block h-full bg-ok transition-[width]" style={{ width: `${(100 * vitamins) / VITAMINS.full}%` }} />
      </span>
    </div>
    <p data-testid="game-score">
      Cholestérol <span className="text-heading text-action">{score}</span>
    </p>
    <p data-testid="game-wave">
      Vague <span className="text-heading">{wave}</span>
    </p>
    <p data-testid="game-burgers" className="flex items-center gap-tight">
      <BurgerIcon />
      Burgers <span className="text-heading">{burgers}</span>
    </p>
  </div>
);

const BurgerIcon: React.FC = () => (
  <svg aria-hidden="true" viewBox="0 0 24 22" className="h-5 w-6 stroke-ink" strokeWidth="2" strokeLinejoin="round">
    <path d="M2 10Q2 2 12 2T22 10Z" fill={PALETTE.bun} />
    <rect x="1.5" y="10" width="21" height="4" rx="2" fill={PALETTE.meat} />
    <path d="M2 14h20v1q0 5 -5 5H7q-5 0 -5 -5Z" fill={PALETTE.bun} />
  </svg>
);
