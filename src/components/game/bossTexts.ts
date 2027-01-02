import type { ParseKeys } from "i18next";
import { BossKind } from "../../game";

const SPROUT_TEXT_KEYS = { nameKey: "game.bosses.sprout.name", arrivalKey: "game.bosses.sprout.arrival", fallKey: "game.bosses.sprout.fall" } as const;
const ENDIVE_TEXT_KEYS = { nameKey: "game.bosses.endive.name", arrivalKey: "game.bosses.endive.arrival", fallKey: "game.bosses.endive.fall" } as const;

export const BOSS_TEXT_KEYS = {
  sprout: SPROUT_TEXT_KEYS,
  endive: ENDIVE_TEXT_KEYS,
  endiveHeart: ENDIVE_TEXT_KEYS,
} as const satisfies Record<BossKind, Record<string, ParseKeys>>;

/** The key of what the banner announces when these bosses arrive. */
export const arrivalKeyOf = (bosses: BossKind[]): ParseKeys => (bosses.length > 1 ? "game.bosses.duoArrival" : BOSS_TEXT_KEYS[bosses[0]].arrivalKey);
