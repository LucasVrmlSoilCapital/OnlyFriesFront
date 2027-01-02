import React from "react";
import { UPGRADE_KINDS } from "../../game";
import { GameStats } from "./stats";
import { heldUpgradeSummary, upgradeName } from "./upgradeTexts";
import { useTranslation } from "react-i18next";

/** The upgrades of the game, on the square: the header keeps its height. */
export const UpgradesHeld: React.FC<Pick<GameStats, "upgrades" | "pickleReturnSeconds"> & { isAboveBossBars: boolean }> = ({ upgrades, pickleReturnSeconds, isAboveBossBars }) => {
  const { t } = useTranslation();
  const heldKinds = UPGRADE_KINDS.filter((kind) => upgrades[kind] > 0);
  if (heldKinds.length === 0) {
    return null;
  }

  return (
    <ul aria-label={t("game.upgradesHeld.label")} className={`pointer-events-none absolute left-between flex flex-col items-start gap-tight font-display max-sm:hidden ${isAboveBossBars ? "bottom-20" : "bottom-between"}`}>
      {heldKinds.map((kind) => {
        const name = upgradeName(kind, upgrades[kind], upgrades);
        const summary = heldUpgradeSummary(kind, { upgrades, pickleReturnSeconds });

        return (
          <li key={kind} className="rounded-sticker border-line border-ink bg-paper px-inside shadow-hard-sm">
            {summary ? t("game.upgradesHeld.nameWithSummary", { name, summary }) : name}
          </li>
        );
      })}
    </ul>
  );
};
