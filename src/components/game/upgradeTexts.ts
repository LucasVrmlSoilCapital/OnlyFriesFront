import type { ParseKeys } from "i18next";
import { BOOSTS, GameState, heldWeapon, isIdleUpgrade, KETCHUP, ketchupPotSize, SPRINT, sprintRunTicks, TICKS_PER_SECOND, UpgradeKind, UPGRADES } from "../../game";
import { GameStats } from "./stats";
import { FORMAT_LOCALES, getLanguage, i18n } from "../../i18n";

// The name keys of each upgrade, one per level, from level 1.
const UPGRADE_NAME_KEYS = {
  multiShot: ["game.upgrades.multiShot.name.level1", "game.upgrades.multiShot.name.level2"],
  blast: ["game.upgrades.blast.name.level1", "game.upgrades.blast.name.level2"],
  sprint: ["game.upgrades.sprint.name.level1", "game.upgrades.sprint.name.level2"],
  bigPot: ["game.upgrades.bigPot.ketchupName"],
  salt: ["game.upgrades.salt.name"],
  doubleSauce: ["game.upgrades.doubleSauce.name"],
  pickle: ["game.upgrades.pickle.name"],
  tartare: ["game.upgrades.tartare.name"],
  piliPili: ["game.upgrades.piliPili.name"],
  picAFrites: ["game.upgrades.picAFrites.name"],
  fricadelle: ["game.upgrades.fricadelle.name"],
  fricadelleSpeciale: ["game.upgrades.fricadelleSpeciale.name"],
  forkPush: ["game.upgrades.forkPush.name"],
} as const satisfies Record<UpgradeKind, readonly ParseKeys[]>;

/** The name of an upgrade at level `level`, from 1. With the fry fork in hand, the big pot is a pack. */
export const upgradeName = (kind: UpgradeKind, level: number, upgrades?: GameState["upgrades"]): string => {
  if (kind === "bigPot" && upgrades && firesForks(upgrades)) {
    return i18n.t("game.upgrades.bigPot.fryForkName");
  }

  return i18n.t(UPGRADE_NAME_KEYS[kind][level - 1]);
};

/** What the next level of an upgrade brings, given those the mascot already has. */
export const upgradeEffect = (kind: UpgradeKind, upgrades: GameState["upgrades"]): string => {
  const level = upgrades[kind] + 1;
  const weapon = firesForks(upgrades) ? "fryFork" : "ketchup";

  switch (kind) {
    case "multiShot":
      return i18n.t(`game.upgrades.multiShot.${weapon}Effect`, { count: level + 1 });
    case "blast":
      return i18n.t("game.upgrades.blast.effect", { count: UPGRADES.blast.offeredBurgers });
    case "sprint":
      return i18n.t("game.upgrades.sprint.effect", { count: sprintRunTicks(level) / TICKS_PER_SECOND });
    case "bigPot":
      return i18n.t(`game.upgrades.bigPot.${weapon}Effect`, {
        shots: ketchupPotSize({ ...upgrades, bigPot: level }),
        shotsBefore: ketchupPotSize(upgrades),
        seconds: secondsText(UPGRADES.bigPot.reloadTicks),
        secondsBefore: secondsText(KETCHUP.reloadTicks),
      });
    case "salt":
      return i18n.t(`game.upgrades.salt.${weapon}Effect`, {
        damage: UPGRADES.salt.shotDamage,
        damageBefore: KETCHUP.damage,
        shots: ketchupPotSize({ ...upgrades, salt: level }),
        shotsBefore: ketchupPotSize(upgrades),
      });
    case "doubleSauce":
      // Both sauces last as long as each other.
      return i18n.t("game.upgrades.doubleSauce.effect", {
        seconds: secondsText(UPGRADES.doubleSauce.sauceTicks),
        secondsBefore: secondsText(BOOSTS.mayo.ticks),
      });
    case "pickle":
      return i18n.t("game.upgrades.pickle.effect", { seconds: secondsText(UPGRADES.pickle.returnTicks) });
    case "tartare":
      return i18n.t("game.upgrades.tartare.effect", { seconds: secondsText(UPGRADES.tartare.puddleTicks) });
    case "piliPili":
      return i18n.t("game.upgrades.piliPili.effect", {
        seconds: secondsText(UPGRADES.piliPili.sprintRefillTicks),
        secondsBefore: secondsText(SPRINT.refillTicks),
      });
    case "picAFrites":
      return i18n.t("game.upgrades.picAFrites.effect", { factor: numberText(UPGRADES.picAFrites.cooldownFactor) });
    case "fricadelle":
      return i18n.t("game.upgrades.fricadelle.effect", { damage: UPGRADES.fricadelle.damage });
    case "fricadelleSpeciale":
      return i18n.t("game.upgrades.fricadelleSpeciale.effect", { damage: UPGRADES.fricadelleSpeciale.burstDamage });
    case "forkPush":
      return i18n.t("game.upgrades.forkPush.effect");
  }
};

/** What a held upgrade gives and costs, in a few words. */
export const heldUpgradeSummary = (
  kind: UpgradeKind,
  { upgrades, pickleReturnSeconds }: Pick<GameStats, "upgrades" | "pickleReturnSeconds">,
): string | null => {
  if (isIdleUpgrade(kind, upgrades)) {
    return i18n.t("game.upgradesHeld.noEffectWithFricadelle");
  }

  switch (kind) {
    case "bigPot":
      return i18n.t("game.upgrades.bigPot.summary", { shots: ketchupPotSize(upgrades), seconds: secondsText(UPGRADES.bigPot.reloadTicks) });
    case "salt":
      return i18n.t(firesForks(upgrades) ? "game.upgrades.salt.fryForkSummary" : "game.upgrades.salt.ketchupSummary", {
        damage: UPGRADES.salt.shotDamage,
        shots: ketchupPotSize(upgrades),
      });
    case "doubleSauce":
      return i18n.t("game.upgrades.doubleSauce.summary", { seconds: secondsText(UPGRADES.doubleSauce.sauceTicks) });
    case "pickle":
      return pickleReturnSeconds > 0
        ? i18n.t("game.upgrades.pickle.returning", { seconds: pickleReturnSeconds })
        : i18n.t("game.upgrades.pickle.summary", { seconds: secondsText(UPGRADES.pickle.returnTicks) });
    case "tartare":
      return i18n.t("game.upgrades.tartare.summary", { seconds: secondsText(UPGRADES.tartare.puddleTicks) });
    case "piliPili":
      return i18n.t("game.upgrades.piliPili.summary", { seconds: secondsText(UPGRADES.piliPili.sprintRefillTicks) });
    case "picAFrites":
      return i18n.t("game.upgrades.picAFrites.summary", { factor: numberText(UPGRADES.picAFrites.cooldownFactor) });
    case "fricadelle":
      return i18n.t("game.upgrades.fricadelle.summary", { damage: UPGRADES.fricadelle.damage });
    case "fricadelleSpeciale":
      return i18n.t("game.upgrades.fricadelleSpeciale.summary");
    case "forkPush":
      return i18n.t("game.upgrades.forkPush.summary");
    case "multiShot":
    case "blast":
    case "sprint":
      return null;
  }
};

const firesForks = (upgrades: GameState["upgrades"]): boolean => heldWeapon(upgrades) === "picAFrites";

const secondsText = (ticks: number): string => numberText(ticks / TICKS_PER_SECOND);

// With the decimal mark of the language shown.
const numberText = (value: number): string => value.toLocaleString(FORMAT_LOCALES[getLanguage()]);
