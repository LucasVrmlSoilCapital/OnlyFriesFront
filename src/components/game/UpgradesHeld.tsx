import React from "react";
import { GameState, UPGRADE_KINDS } from "../../game";
import { heldUpgradeSummary, upgradeName } from "./upgradeTexts";

/** Les améliorations de la partie, sur la place : l'en-tête garde sa hauteur. */
export const UpgradesHeld: React.FC<{ upgrades: GameState["upgrades"] }> = ({ upgrades }) => {
  const heldKinds = UPGRADE_KINDS.filter((kind) => upgrades[kind] > 0);
  if (heldKinds.length === 0) {
    return null;
  }

  return (
    <ul aria-label="Améliorations" className="pointer-events-none absolute bottom-between left-between flex flex-col items-start gap-tight font-display">
      {heldKinds.map((kind) => {
        const summary = heldUpgradeSummary(kind, upgrades);

        return (
          <li key={kind} className="rounded-sticker border-line border-ink bg-paper px-inside shadow-hard-sm">
            {upgradeName(kind, upgrades[kind])}
            {summary && ` : ${summary}`}
          </li>
        );
      })}
    </ul>
  );
};
