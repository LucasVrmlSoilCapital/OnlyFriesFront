import { BOOSTS } from "./config";
import { BoostKind, DropKind, GameState, StepResult } from "./state";
import { tickDown } from "./tickDown";

export const BOOST_KINDS = Object.keys(BOOSTS) as BoostKind[];

export const isBoost = (kind: DropKind): kind is BoostKind => (BOOST_KINDS as DropKind[]).includes(kind);

/** Lance l'effet d'un bonus : le reprendre repart pour toute sa durée. */
export const startBoost = (boostTicks: GameState["boostTicks"], kind: BoostKind): GameState["boostTicks"] => ({
  ...boostTicks,
  [kind]: BOOSTS[kind].ticks,
});

export const wearOffBoosts = (state: GameState): StepResult => {
  const boostTicks = { ...state.boostTicks };
  for (const kind of BOOST_KINDS) {
    boostTicks[kind] = tickDown(boostTicks[kind]);
  }

  return { state: { ...state, boostTicks }, events: [] };
};
