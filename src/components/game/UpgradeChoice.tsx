import React, { useEffect, useState } from "react";
import { canChooseUpgrade, GameState, UPGRADE_KINDS, UpgradeKind } from "../../game";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { FOCUS_CLASSES } from "../design/focusClasses";
import { upgradeEffect, upgradeName } from "./upgradeTexts";

// Le temps de lâcher la souris : un clic destiné à tirer ne doit rien choisir.
const ARMING_DELAY_MS = 600;

interface UpgradeChoiceProps {
  /** Les améliorations que la mascotte a déjà. */
  upgrades: GameState["upgrades"];
  onChoose: (kind: UpgradeKind) => void;
}

export const UpgradeChoice: React.FC<UpgradeChoiceProps> = ({ upgrades, onChoose }) => {
  const [isArmed, setIsArmed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsArmed(true), ARMING_DELAY_MS);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-between bg-ink/60 p-inside">
      <p className="font-display text-title uppercase text-paper">Boss battu !</p>
      <p className="font-display text-heading text-paper">Choisissez une amélioration</p>
      <ul className="flex flex-wrap items-stretch justify-center gap-between">
        {UPGRADE_KINDS.map((kind, index) => (
          <li key={kind} className="flex w-52">
            <UpgradeCard
              kind={kind}
              level={upgrades[kind]}
              digit={index + 1}
              isArmed={isArmed}
              isAtHighestLevel={!canChooseUpgrade(upgrades, kind)}
              onChoose={onChoose}
            />
          </li>
        ))}
      </ul>
    </div>
  );
};

interface UpgradeCardProps {
  kind: UpgradeKind;
  level: number;
  digit: number;
  isArmed: boolean;
  isAtHighestLevel: boolean;
  onChoose: (kind: UpgradeKind) => void;
}

const UpgradeCard: React.FC<UpgradeCardProps> = ({ kind, level, digit, isArmed, isAtHighestLevel, onChoose }) => {
  const shownLevel = isAtHighestLevel ? level : level + 1;

  return (
    <button
      type="button"
      disabled={!isArmed || isAtHighestLevel}
      onClick={() => onChoose(kind)}
      className={`flex w-full flex-col items-center gap-tight p-between text-center ${BLOCK_CLASSES} ${FOCUS_CLASSES} ${isAtHighestLevel ? "opacity-50" : "hover:bg-page"}`}
    >
      <span className="font-display text-heading">{upgradeName(kind, shownLevel)}</span>
      <span>{isAtHighestLevel ? "Déjà au maximum" : upgradeEffect(kind, shownLevel)}</span>
      <span aria-hidden="true" className="mt-auto rounded-sticker border-line border-ink bg-paper px-inside font-display">
        {digit}
      </span>
    </button>
  );
};
