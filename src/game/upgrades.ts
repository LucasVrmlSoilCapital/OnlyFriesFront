import { BURGER, ENEMIES, SPRINT, UPGRADES } from "./config";
import { GameState, StepResult, UpgradeKind } from "./state";
import { tickDown } from "./tickDown";

export const UPGRADE_KINDS: UpgradeKind[] = ["multiShot", "blast", "sprint"];

export const isAwaitingUpgrade = ({ isOver, upgradeOfferTicks }: GameState): boolean => !isOver && upgradeOfferTicks === 0;

export const applyChosenUpgrade = (state: GameState, kind: UpgradeKind | undefined): GameState => {
  if (kind === undefined || !canChooseUpgrade(state.upgrades, kind)) {
    return state;
  }

  const upgrades = { ...state.upgrades, [kind]: state.upgrades[kind] + 1 };
  const offeredBurgers = kind === "blast" ? UPGRADES.blast.offeredBurgers : 0;
  const player = { ...state.player, burgerCount: state.player.burgerCount + offeredBurgers };

  return { ...state, player, upgrades, upgradeOfferTicks: null };
};

/** Un boss battu pendant ce tick donne droit à une amélioration, proposée un moment plus tard. */
export const offerUpgrade = (state: GameState): StepResult => {
  const isBossDefeated = state.enemies.some(({ kind, health }) => ENEMIES[kind].isBoss && health <= 0);
  if (isBossDefeated && UPGRADE_KINDS.some((kind) => canChooseUpgrade(state.upgrades, kind))) {
    return { state: { ...state, upgradeOfferTicks: UPGRADES.offerDelayTicks }, events: [] };
  }
  if (state.upgradeOfferTicks === null) {
    return { state, events: [] };
  }

  return { state: { ...state, upgradeOfferTicks: tickDown(state.upgradeOfferTicks) }, events: [] };
};

export const canChooseUpgrade = (upgrades: GameState["upgrades"], kind: UpgradeKind): boolean => upgrades[kind] < UPGRADES.highestLevel;

export const ketchupPerShot = ({ multiShot }: GameState["upgrades"]): number => 1 + multiShot;

export const burgerBlastRadius = ({ blast }: GameState["upgrades"]): number => BURGER.blastRadius + blast * UPGRADES.blast.addedRadius;

/** Le temps de course que tient une jauge pleine. */
export const sprintRunTicks = ({ sprint }: GameState["upgrades"]): number => SPRINT.runTicks + sprint * UPGRADES.sprint.addedRunTicks;
