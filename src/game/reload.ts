import { GameState, StepResult, TickInput } from "./state";
import { tickDown } from "./tickDown";
import { hasPot, ketchupPotSize, potReloadTicks } from "./upgrades";

/** Recharge le pot : de lui-même quand il est vide, à la demande du joueur quand il est entamé. */
export const reloadPot = (state: GameState, { isReloadKeyPressed }: TickInput): StepResult => {
  const { player } = state;
  if (!hasPot(state.upgrades)) {
    return { state, events: [] };
  }
  if (player.reloadTicksLeft > 0) {
    return advanceReload(state);
  }
  const isReloadAskedFor = isReloadKeyPressed && player.shotsLeft < ketchupPotSize(state.upgrades);
  if (player.shotsLeft > 0 && !isReloadAskedFor) {
    return { state, events: [] };
  }

  return {
    state: { ...state, player: { ...player, reloadTicksLeft: potReloadTicks(state.upgrades.bigPot) } },
    events: [{ type: "reloadStarted" }],
  };
};

const advanceReload = (state: GameState): StepResult => {
  const { player } = state;
  const reloadTicksLeft = tickDown(player.reloadTicksLeft);
  if (reloadTicksLeft > 0) {
    return { state: { ...state, player: { ...player, reloadTicksLeft } }, events: [] };
  }

  return {
    state: { ...state, player: { ...player, reloadTicksLeft, shotsLeft: ketchupPotSize(state.upgrades) } },
    events: [{ type: "reloadEnded" }],
  };
};
