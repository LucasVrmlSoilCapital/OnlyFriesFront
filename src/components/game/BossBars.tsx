import React from "react";
import { BOSS_TEXTS } from "./bossTexts";
import { Meter } from "./Meter";
import { BossLife } from "./stats";

/** La barre de chaque boss au combat, côte à côte en bas de la place. */
export const BossBars: React.FC<{ bosses: BossLife[] }> = ({ bosses }) => {
  // Plus étroites à deux : les améliorations du joueur gardent leur coin.
  const widthClassName = bosses.length > 1 ? "w-1/4" : "w-2/5";

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-tight flex justify-center gap-between font-display">
      {bosses.map(({ kind, health, maxHealth }) => {
        const { name } = BOSS_TEXTS[kind];

        return (
          <div key={name} className={`flex flex-col items-center ${widthClassName}`}>
            <span className="rounded-t-sticker border-line border-b-0 border-ink bg-paper px-inside">{name}</span>
            <Meter label={name} value={health} max={maxHealth} className="h-6 w-full shadow-hard-sm" fillClassName="bg-action" />
          </div>
        );
      })}
    </div>
  );
};
