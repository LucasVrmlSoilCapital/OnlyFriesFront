import { BOOSTS, UPGRADES } from "./config";
import { BoostKind, DropKind, GameState, StepResult } from "./state";
import { tickDown } from "./tickDown";

export const BOOST_KINDS = Object.keys(BOOSTS) as BoostKind[];

export const isBoost = (kind: DropKind): kind is BoostKind => (BOOST_KINDS as DropKind[]).includes(kind);

/** Starts the effect of a boost: taking it again restarts its full duration. */
export const startBoost = (
  boostTicks: GameState["boostTicks"],
  kind: BoostKind,
  doubleSauceLevel: number,
): GameState["boostTicks"] => ({
  ...boostTicks,
  [kind]: boostDurationTicks(kind, doubleSauceLevel),
});

/** How long the effect of a picked up boost lasts. */
export const boostDurationTicks = (kind: BoostKind, doubleSauceLevel: number): number =>
  doubleSauceLevel > 0 ? UPGRADES.doubleSauce.sauceTicks : BOOSTS[kind].ticks;

export const wearOffBoosts = (state: GameState): StepResult => {
  const boostTicks = { ...state.boostTicks };
  for (const kind of BOOST_KINDS) {
    boostTicks[kind] = tickDown(boostTicks[kind]);
  }

  return { state: { ...state, boostTicks }, events: [] };
};
