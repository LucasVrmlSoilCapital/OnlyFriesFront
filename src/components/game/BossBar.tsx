import React from "react";
import { BOSS_TEXTS } from "./bossTexts";
import { Meter } from "./Meter";
import { BossLife } from "./stats";

export const BossBar: React.FC<BossLife> = ({ kind, health, maxHealth }) => {
  const { name } = BOSS_TEXTS[kind];

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-tight flex flex-col items-center font-display">
      <span className="rounded-t-sticker border-line border-b-0 border-ink bg-paper px-inside">{name}</span>
      <Meter label={name} value={health} max={maxHealth} className="h-6 w-2/5 shadow-hard-sm" fillClassName="bg-action" />
    </div>
  );
};
