import { BossKind } from "../../game";

const SPROUT_TEXTS = { name: "Le Roi Chou", arrival: "Le Roi Chou arrive !", fall: "LE ROI EST TOMBÉ !" };
const ENDIVE_TEXTS = { name: "Le Baron Chicon", arrival: "Le Baron Chicon arrive !", fall: "LE BARON EST TOMBÉ !" };

export const BOSS_TEXTS: Record<BossKind, { name: string; arrival: string; fall: string }> = {
  sprout: SPROUT_TEXTS,
  endive: ENDIVE_TEXTS,
  endiveHeart: ENDIVE_TEXTS,
};

const DUO_ARRIVAL = "Le Roi et le Baron arrivent !";

/** Ce que la bannière annonce quand ces boss arrivent. */
export const arrivalOf = (bosses: BossKind[]): string => (bosses.length > 1 ? DUO_ARRIVAL : BOSS_TEXTS[bosses[0]].arrival);
