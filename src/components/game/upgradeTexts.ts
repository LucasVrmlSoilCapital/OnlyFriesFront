import { sprintRunTicks, TICKS_PER_SECOND, UpgradeKind, UPGRADES } from "../../game";

const UPGRADE_NAMES: Record<UpgradeKind, string[]> = {
  multiShot: ["Double tir", "Triple tir"],
  blast: ["Méga burger", "Méga burger ×2"],
  sprint: ["Long sprint", "Long sprint ×2"],
};

/** Le nom d'une amélioration au niveau `level`, à partir de 1. */
export const upgradeName = (kind: UpgradeKind, level: number): string => UPGRADE_NAMES[kind][level - 1];

/** Ce qu'apporte une amélioration quand elle passe au niveau `level`. */
export const upgradeEffect = (kind: UpgradeKind, level: number): string => {
  switch (kind) {
    case "multiShot":
      return `${level + 1} giclées de ketchup à chaque tir, mais moins souvent`;
    case "blast":
      return `Explosion plus large, et ${UPGRADES.blast.offeredBurgers} burgers offerts`;
    case "sprint": {
      const seconds = sprintRunTicks(level) / TICKS_PER_SECOND;

      return `La jauge tient ${seconds} secondes de course`;
    }
  }
};
