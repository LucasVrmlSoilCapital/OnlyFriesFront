import React from "react";
import { Meter } from "./Meter";
import { BossLife } from "./stats";

const BOSS_NAME = "Le Roi Chou";

export const BossBar: React.FC<BossLife> = ({ health, maxHealth }) => (
  <div className="pointer-events-none absolute inset-x-0 bottom-tight flex flex-col items-center font-display">
    <span className="rounded-t-sticker border-line border-b-0 border-ink bg-paper px-inside">{BOSS_NAME}</span>
    <Meter label={BOSS_NAME} value={health} max={maxHealth} className="h-6 w-2/5 shadow-hard-sm" fillClassName="bg-action" />
  </div>
);
