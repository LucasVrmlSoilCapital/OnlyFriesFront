import { BOOSTS, GameState, isIdleUpgrade, KETCHUP, ketchupPotSize, SPRINT, sprintRunTicks, TICKS_PER_SECOND, UpgradeKind, UPGRADES } from "../../game";
import { GameStats } from "./stats";

const UPGRADE_NAMES: Record<UpgradeKind, string[]> = {
  multiShot: ["Double tir", "Triple tir"],
  blast: ["Méga burger", "Méga burger ×2"],
  sprint: ["Long sprint", "Long sprint ×2"],
  bigPot: ["Grand pot"],
  salt: ["Sel"],
  doubleSauce: ["Double sauce"],
  pickle: ["Cornichon"],
  tartare: ["Tartare"],
  piliPili: ["Pili-pili"],
  picAFrites: ["Pic à frites"],
  fricadelle: ["Fricadelle"],
  fricadelleSpeciale: ["Fricadelle spéciale"],
  forkPush: ["Coup de fourchette"],
};

/** Le nom d'une amélioration au niveau `level`, à partir de 1. */
export const upgradeName = (kind: UpgradeKind, level: number): string => UPGRADE_NAMES[kind][level - 1];

/** Ce qu'apporte le niveau suivant d'une amélioration, compte tenu de celles que la mascotte a déjà. */
export const upgradeEffect = (kind: UpgradeKind, upgrades: GameState["upgrades"]): string => {
  const level = upgrades[kind] + 1;

  switch (kind) {
    case "multiShot":
      return `${level + 1} giclées de ketchup à chaque tir, mais moins souvent`;
    case "blast":
      return `Explosion plus large, et ${UPGRADES.blast.offeredBurgers} burgers offerts`;
    case "sprint": {
      const seconds = sprintRunTicks(level) / TICKS_PER_SECOND;

      return `La jauge tient ${seconds} secondes de course`;
    }
    case "bigPot":
      return `${ketchupPotSize({ ...upgrades, bigPot: level })} tirs par pot au lieu de ${ketchupPotSize(upgrades)}, mais la recharge prend ${secondsText(UPGRADES.bigPot.reloadTicks)} s au lieu de ${secondsText(KETCHUP.reloadTicks)} s`;
    case "salt":
      return `Chaque giclée fait ${UPGRADES.salt.shotDamage} dégâts au lieu de ${KETCHUP.damage}, mais le pot tient ${ketchupPotSize({ ...upgrades, salt: level })} tirs au lieu de ${ketchupPotSize(upgrades)}`;
    case "doubleSauce":
      // Les deux sauces durent aussi longtemps l'une que l'autre.
      return `La mayo et la samouraï durent ${secondsText(UPGRADES.doubleSauce.sauceTicks)} s au lieu de ${secondsText(BOOSTS.mayo.ticks)} s`;
    case "pickle":
      return `Il encaisse un coup à votre place, mais il met ${secondsText(UPGRADES.pickle.returnTicks)} s à revenir`;
    case "tartare":
      return `Chaque légume battu laisse pendant ${secondsText(UPGRADES.tartare.puddleTicks)} s une flaque qui ralentit les légumes, mais pas les boss`;
    case "piliPili":
      return `Le sprint laisse un feu qui brûle les légumes, pas vous, mais la jauge se remplit en ${secondsText(UPGRADES.piliPili.sprintRefillTicks)} s au lieu de ${secondsText(SPRINT.refillTicks)} s`;
    case "picAFrites":
      return `Remplace le ketchup : le tir traverse tous les légumes de sa ligne, mais part ${frenchNumber(UPGRADES.picAFrites.cooldownFactor)} fois moins souvent`;
    case "fricadelle":
      return `Remplace le ketchup : la fricadelle fait ${UPGRADES.fricadelle.damage} dégâts à l'aller et ${UPGRADES.fricadelle.damage} au retour, mais vous la relancez seulement quand elle est revenue`;
    case "fricadelleSpeciale":
      return `Au bout de son vol, la fricadelle éclate et fait ${UPGRADES.fricadelleSpeciale.burstDamage} dégâts tout autour, mais elle revient plus lentement`;
    case "forkPush":
      return "Chaque légume traversé recule, sauf les boss, mais les fourchettes partent moins souvent";
  }
};

/** Ce qu'une amélioration tenue donne et coûte, en peu de mots. */
export const heldUpgradeSummary = (
  kind: UpgradeKind,
  { upgrades, pickleReturnSeconds }: Pick<GameStats, "upgrades" | "pickleReturnSeconds">,
): string | null => {
  if (isIdleUpgrade(kind, upgrades)) {
    return "sans effet avec la Fricadelle";
  }

  switch (kind) {
    case "bigPot":
      return `${ketchupPotSize(upgrades)} tirs, mais recharge en ${secondsText(UPGRADES.bigPot.reloadTicks)} s`;
    case "salt":
      return `${UPGRADES.salt.shotDamage} dégâts par giclée, mais ${ketchupPotSize(upgrades)} tirs par pot`;
    case "doubleSauce":
      return `mayo et samouraï de ${secondsText(UPGRADES.doubleSauce.sauceTicks)} s`;
    case "pickle":
      return pickleReturnSeconds > 0
        ? `de retour dans ${pickleReturnSeconds} s`
        : `encaisse un coup, mais met ${secondsText(UPGRADES.pickle.returnTicks)} s à revenir`;
    case "tartare":
      return `flaques de ${secondsText(UPGRADES.tartare.puddleTicks)} s qui ralentissent les légumes`;
    case "piliPili":
      return `le sprint brûle les légumes, mais la jauge se remplit en ${secondsText(UPGRADES.piliPili.sprintRefillTicks)} s`;
    case "picAFrites":
      return `traverse les légumes, mais tire ${frenchNumber(UPGRADES.picAFrites.cooldownFactor)} fois moins souvent`;
    case "fricadelle":
      return `${UPGRADES.fricadelle.damage} dégâts à l'aller et ${UPGRADES.fricadelle.damage} au retour, mais un seul lancer à la fois`;
    case "fricadelleSpeciale":
      return "éclate au bout de son vol, mais revient plus lentement";
    case "forkPush":
      return "repousse les légumes, mais tire encore moins souvent";
    case "multiShot":
    case "blast":
    case "sprint":
      return null;
  }
};

const secondsText = (ticks: number): string => frenchNumber(ticks / TICKS_PER_SECOND);

// Avec la virgule des décimales françaises.
const frenchNumber = (value: number): string => value.toLocaleString("fr-FR");
