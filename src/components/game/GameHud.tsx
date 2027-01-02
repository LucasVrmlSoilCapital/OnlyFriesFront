import React from "react";
import { VITAMINS } from "../../game";
import { PALETTE } from "./draw/pen";
import { Meter } from "./Meter";
import { GameStats } from "./stats";
import { Trans, useTranslation } from "react-i18next";

export const GameHud: React.FC<Omit<GameStats, "boosts" | "bosses" | "upgrades" | "pickleReturnSeconds" | "shotsLeft" | "reloadPercent">> = ({ vitamins, score, wave, burgers, isAutoShootingOn, sprintPercent }) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap items-center gap-between font-display">
      <div className="flex items-center gap-tight">
        <span>{t("game.hud.vitamins")}</span>
        <Meter label={t("game.hud.vitamins")} value={vitamins} max={VITAMINS.full} className="h-5 w-56" fillClassName="bg-ok" />
      </div>
      <div className="flex items-center gap-tight">
        <span>{t("game.hud.sprint")}</span>
        <Meter label={t("game.hud.sprint")} value={sprintPercent} max={100} className="h-5 w-28" fillClassName="bg-page" />
      </div>
      <p data-testid="game-score">
        <Trans t={t} i18nKey="game.hud.score" values={{ score }} components={{ value: <span className="text-heading text-action" /> }} />
      </p>
      <p data-testid="game-wave">
        <Trans t={t} i18nKey="game.hud.wave" values={{ wave }} components={{ value: <span className="text-heading" /> }} />
      </p>
      <p data-testid="game-burgers" className="flex items-center gap-tight">
        <BurgerIcon />
        <span>
        <Trans t={t} i18nKey="game.hud.burgers" values={{ burgers }} components={{ value: <span className="text-heading" /> }} />
      </span>
      </p>
      {isAutoShootingOn && (
        <p className="rounded-sticker border-line border-ink bg-page px-inside">{t("game.hud.autoShooting")}</p>
      )}
    </div>
  );
};

const BurgerIcon: React.FC = () => (
  <svg aria-hidden="true" viewBox="0 0 24 22" className="h-5 w-6 stroke-ink" strokeWidth="2" strokeLinejoin="round">
    <path d="M2 10Q2 2 12 2T22 10Z" fill={PALETTE.bun} />
    <rect x="1.5" y="10" width="21" height="4" rx="2" fill={PALETTE.meat} />
    <path d="M2 14h20v1q0 5 -5 5H7q-5 0 -5 -5Z" fill={PALETTE.bun} />
  </svg>
);
