import React, { useEffect, useState } from "react";
import { GameState, UpgradeKind } from "../../game";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { FOCUS_CLASSES } from "../design/focusClasses";
import { upgradeEffect, upgradeName } from "./upgradeTexts";

// Le temps de lâcher la souris : un clic destiné à tirer ne doit rien choisir.
const ARMING_DELAY_MS = 600;

interface UpgradeChoiceProps {
  /** Les cartes proposées, dans l'ordre des chiffres qui les prennent. */
  offer: UpgradeKind[];
  /** Les améliorations que la mascotte a déjà. */
  upgrades: GameState["upgrades"];
  onChoose: (kind: UpgradeKind) => void;
}

export const UpgradeChoice: React.FC<UpgradeChoiceProps> = ({ offer, upgrades, onChoose }) => {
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
        {offer.map((kind, index) => (
          <li key={kind} className="flex w-52">
            <UpgradeCard kind={kind} upgrades={upgrades} digit={index + 1} isArmed={isArmed} onChoose={onChoose} />
          </li>
        ))}
      </ul>
    </div>
  );
};

interface UpgradeCardProps {
  kind: UpgradeKind;
  /** Les améliorations que la mascotte a déjà. */
  upgrades: GameState["upgrades"];
  digit: number;
  isArmed: boolean;
  onChoose: (kind: UpgradeKind) => void;
}

const UpgradeCard: React.FC<UpgradeCardProps> = ({ kind, upgrades, digit, isArmed, onChoose }) => (
  <button
    type="button"
    disabled={!isArmed}
    onClick={() => onChoose(kind)}
    className={`flex w-full flex-col items-center gap-tight p-between text-center hover:bg-page ${BLOCK_CLASSES} ${FOCUS_CLASSES}`}
  >
    <span className="font-display text-heading">{upgradeName(kind, upgrades[kind] + 1)}</span>
    <span>{upgradeEffect(kind, upgrades)}</span>
    <span aria-hidden="true" className="mt-auto rounded-sticker border-line border-ink bg-paper px-inside font-display">
      {digit}
    </span>
  </button>
);
