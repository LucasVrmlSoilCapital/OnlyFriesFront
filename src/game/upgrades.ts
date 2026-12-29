import { ENEMIES, UPGRADES } from "./config";
import { GameState, StepResult, UpgradeKind } from "./state";
import { tickDown } from "./tickDown";

export const isAwaitingUpgrade = ({ upgradeOfferTicks }: GameState): boolean => upgradeOfferTicks === 0;

export const applyChosenUpgrade = (state: GameState, kind: UpgradeKind | null): GameState => {
  if (kind === null) {
    return state;
  }

  const upgrades = { ...state.upgrades, [kind]: state.upgrades[kind] + 1 };

  return { ...state, upgrades, upgradeOfferTicks: null };
};

/** Un boss battu pendant ce tick donne droit à une amélioration, proposée un moment plus tard. */
export const offerUpgrade = (state: GameState): StepResult => {
  const isBossDefeated = state.enemies.some(({ kind, health }) => ENEMIES[kind].isBoss && health <= 0);
  if (isBossDefeated) {
    return { state: { ...state, upgradeOfferTicks: UPGRADES.offerDelayTicks }, events: [] };
  }
  if (state.upgradeOfferTicks === null) {
    return { state, events: [] };
  }

  return { state: { ...state, upgradeOfferTicks: tickDown(state.upgradeOfferTicks) }, events: [] };
};
