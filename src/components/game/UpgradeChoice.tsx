import React, { useEffect, useState } from "react";
import { GameState, isWeapon, UpgradeKind } from "../../game";
import { Agria } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { FOCUS_CLASSES } from "../design/focusClasses";
import { STICKER_CLASSES } from "../design/stickerClasses";
import { upgradeEffect, upgradeName } from "./upgradeTexts";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation();
  const [isArmed, setIsArmed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsArmed(true), ARMING_DELAY_MS);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="absolute inset-0 flex overflow-y-auto bg-ink/60 px-tight sm:p-inside">
      <div className="m-auto flex w-full flex-col items-center sm:w-auto">
        {/* Sur téléphone, Agria est à côté du titre : avec Agria sous le titre, les trois cartes ne tiennent pas dans la fenêtre. */}
        <div className="flex items-end justify-center gap-tight sm:flex-col sm:items-center sm:gap-0">
          <div className="mb-tight text-center sm:mb-0">
            <p className="font-display text-heading uppercase text-paper sm:text-title">{t("game.upgradeChoice.title")}</p>
            <p className="font-display text-body text-paper sm:text-heading">{t("game.upgradeChoice.instruction")}</p>
          </div>
          {/* Le comptoir passe devant le pied d'Agria. */}
          <Agria className="order-first h-[min(8rem,22cqh)] shrink-0 sm:order-none sm:h-[min(11rem,28cqh)]" />
        </div>
        <ul className="relative flex w-full flex-col items-stretch justify-center gap-tight rounded-block border-line border-ink bg-fry p-tight shadow-hard sm:w-auto sm:flex-row sm:gap-between sm:p-inside">
          {offer.map((kind, index) => (
            <li key={kind} className="flex sm:w-60">
              <UpgradeCard kind={kind} upgrades={upgrades} digit={index + 1} isArmed={isArmed} onChoose={onChoose} />
            </li>
          ))}
        </ul>
      </div>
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

const UpgradeCard: React.FC<UpgradeCardProps> = ({ kind, upgrades, digit, isArmed, onChoose }) => {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      disabled={!isArmed}
      onClick={() => onChoose(kind)}
      className={`relative flex w-full flex-col items-center p-tight text-center text-note hover:bg-page sm:gap-tight sm:p-inside sm:text-body ${BLOCK_CLASSES} ${FOCUS_CLASSES}`}
    >
      {/* À cheval sur le bord de la carte, la marque ne la grandit pas : les trois cartes tiennent dans la fenêtre. */}
      {isWeapon(kind) && <span className={`absolute -top-3 left-tight text-note ${STICKER_CLASSES}`}>{t("game.upgradeChoice.weaponTag")}</span>}
      <span className="font-display text-body sm:text-heading">{upgradeName(kind, upgrades[kind] + 1, upgrades)}</span>
      <span>{upgradeEffect(kind, upgrades)}</span>
      <span aria-hidden="true" className="absolute right-tight top-tight rounded-sticker border-line border-ink bg-paper px-tight font-display sm:static sm:mt-auto sm:px-inside">
        {digit}
      </span>
    </button>
  );
};
