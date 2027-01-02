import React from "react";
import { BOSS_TEXT_KEYS } from "./bossTexts";
import { Meter } from "./Meter";
import { BossLife } from "./stats";
import { useTranslation } from "react-i18next";

/** Each fighting boss's bar, side by side at the bottom of the square. */
export const BossBars: React.FC<{ bosses: BossLife[] }> = ({ bosses }) => {
  const { t } = useTranslation();
  // Narrower with two: the player's upgrades keep their corner. On a small drawing, the two bars
  // therefore leave 10rem free on the left and on the right. In the calculation,
  // 10.5rem stands for these 10rem plus half of the 1rem gap between the bars.
  const widthClassName = bosses.length > 1 ? "w-2/5 sm:w-[min(25%,50%-10.5rem)]" : "w-2/5";

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-between flex justify-center gap-between font-display max-sm:flex-col max-sm:items-start max-sm:gap-tight max-sm:pl-tight">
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
