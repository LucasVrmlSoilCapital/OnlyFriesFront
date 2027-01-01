import { BURGER, ENEMIES, KETCHUP, SPRINT, UPGRADES } from "./config";
import { GameState, StepResult, UpgradeKind } from "./state";
import { tickDown } from "./tickDown";

export const UPGRADE_KINDS: UpgradeKind[] = ["multiShot", "blast", "sprint", "bigPot"];

export const isAwaitingUpgrade = ({ isOver, upgradeOfferTicks }: GameState): boolean => !isOver && upgradeOfferTicks === 0;

export const applyChosenUpgrade = (state: GameState, kind: UpgradeKind | undefined): GameState => {
  if (kind === undefined || !state.upgradeOffer.includes(kind)) {
    return state;
  }

  const upgrades = { ...state.upgrades, [kind]: state.upgrades[kind] + 1 };
  const offeredBurgers = kind === "blast" ? UPGRADES.blast.offeredBurgers : 0;
  const player = { ...state.player, burgerCount: state.player.burgerCount + offeredBurgers };

  return { ...state, player, upgrades, upgradeOfferTicks: null, upgradeOffer: [] };
};

/** Battre le dernier boss encore debout donne droit à une amélioration, proposée un moment plus tard. */
export const offerUpgrade = (state: GameState): StepResult => {
  const bosses = state.enemies.filter(({ kind }) => ENEMIES[kind].isBoss);
  const isLastBossDefeated = bosses.length > 0 && bosses.every(({ health }) => health <= 0);
  const takableKinds = UPGRADE_KINDS.filter((kind) => canChooseUpgrade(state.upgrades, kind));
  if (isLastBossDefeated && takableKinds.length > 0) {
    return { state: { ...state, upgradeOfferTicks: UPGRADES.offerDelayTicks, upgradeOffer: takableKinds }, events: [] };
  }
  if (state.upgradeOfferTicks === null) {
    return { state, events: [] };
  }

  return { state: { ...state, upgradeOfferTicks: tickDown(state.upgradeOfferTicks) }, events: [] };
};

export const canChooseUpgrade = (upgrades: GameState["upgrades"], kind: UpgradeKind): boolean => upgrades[kind] < UPGRADES.highestLevels[kind];

export const ketchupPerShot = (multiShotLevel: number): number => 1 + multiShotLevel;

/** Ce par quoi l'attente entre deux tirs est multipliée. */
export const shotCooldownFactor = (multiShotLevel: number): number => 1 + multiShotLevel * UPGRADES.multiShot.addedCooldownShare;

export const burgerBlastRadius = (blastLevel: number): number => BURGER.blastRadius + blastLevel * UPGRADES.blast.addedRadius;

/** Le temps de course que tient une jauge pleine. */
export const sprintRunTicks = (sprintLevel: number): number => SPRINT.runTicks + sprintLevel * UPGRADES.sprint.addedRunTicks;

export const ketchupPotSize = (bigPotLevel: number): number => (bigPotLevel > 0 ? UPGRADES.bigPot.potSize : KETCHUP.potSize);

export const potReloadTicks = (bigPotLevel: number): number => (bigPotLevel > 0 ? UPGRADES.bigPot.reloadTicks : KETCHUP.reloadTicks);
