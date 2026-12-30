import { KETCHUP } from "./config";
import { GameState, StepResult } from "./state";
import { tickDown } from "./tickDown";

/** Recharge le pot de lui-même quand il est vide. */
export const reloadPot = (state: GameState): StepResult => {
  const { player } = state;
  if (player.reloadTicksLeft > 0) {
    return advanceReload(state);
  }
  if (player.shotsLeft > 0) {
    return { state, events: [] };
  }

  return {
    state: { ...state, player: { ...player, reloadTicksLeft: KETCHUP.reloadTicks } },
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
    state: { ...state, player: { ...player, reloadTicksLeft, shotsLeft: KETCHUP.potSize } },
    events: [{ type: "reloadEnded" }],
  };
};
