import React from "react";
import { BOSS_TEXT_KEYS } from "./bossTexts";
import { Meter } from "./Meter";
import { BossLife } from "./stats";
import { useTranslation } from "react-i18next";

/** La barre de chaque boss au combat, côte à côte en bas de la place. */
export const BossBars: React.FC<{ bosses: BossLife[] }> = ({ bosses }) => {
  const { t } = useTranslation();
  // Plus étroites à deux : les améliorations du joueur gardent leur coin. Sur un petit dessin, les deux barres
  // laissent donc 10rem libres à gauche et à droite. Dans le calcul,
  // 10,5rem valent ces 10rem plus la moitié de l'écart de 1rem entre les barres.
  const widthClassName = bosses.length > 1 ? "w-[min(25%,50%-10.5rem)]" : "w-2/5";

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-between flex justify-center gap-between font-display">
      {bosses.map(({ kind, health, maxHealth }) => {
        const { nameKey } = BOSS_TEXT_KEYS[kind];
        const name = t(nameKey);

        return (
          <div key={nameKey} className={`flex flex-col items-center ${widthClassName}`}>
            <span className="whitespace-nowrap rounded-t-sticker border-line border-b-0 border-ink bg-paper px-inside">{name}</span>
            <Meter label={name} value={health} max={maxHealth} className="h-6 w-full shadow-hard-sm" fillClassName="bg-action" />
          </div>
        );
      })}
    </div>
  );
};
