import { BossKind } from "../../game";

const SPROUT_TEXTS = { name: "Le Roi Chou", arrival: "Le Roi Chou arrive !", fall: "LE ROI EST TOMBÉ !" };
const ENDIVE_TEXTS = { name: "Le Baron Chicon", arrival: "Le Baron Chicon arrive !", fall: "LE BARON EST TOMBÉ !" };

export const BOSS_TEXTS: Record<BossKind, { name: string; arrival: string; fall: string }> = {
  sprout: SPROUT_TEXTS,
  endive: ENDIVE_TEXTS,
  endiveHeart: ENDIVE_TEXTS,
};
