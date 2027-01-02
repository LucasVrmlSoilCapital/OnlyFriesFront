import { moveBigLeaves } from "./bigLeaf";
import { wearOffBoosts } from "./boosts";
import { advanceDuoTurn } from "./duoTurns";
import { flyBurgers, throwBurger } from "./burgers";
import { unleashDefeatPowers } from "./defeatPowers";
import { throwFireBalls } from "./fireBalls";
import { burnInFireTrails, dissipateFireTrails, layFireTrails } from "./fireTrails";
import { pickUpDrops, removeDefeatedEnemies, wearOffDrops } from "./drops";
import { fireGuns, moveEnemies } from "./enemies";
import { callGuard } from "./guard";
import { moveOnionClouds, releaseOnionClouds } from "./onionClouds";
import { burnInPiliPiliFlames, dissipatePiliPiliFlames, layPiliPiliFlames } from "./piliPili";
import { movePlayer } from "./player";
import { reloadPot } from "./reload";
import { applyChosenUpgrade, isAwaitingUpgrade, offerUpgrade } from "./upgrades";
import { endGameWhenFull, hurtPlayer } from "./playerHits";
import { separateEnemies } from "./separation";
import { shedLeaves } from "./shedding";
import { moveEnemyShots, moveShots, fireWeapon } from "./shots";
import { breatheSpores, dissipateSporePatches, sowSporePatches } from "./sporePatches";
import { dissipateTartarePuddles, leaveTartarePuddles } from "./tartare";
import { admitWaitingEnemies, advanceWaves } from "./waves";
import { GameState, StepResult, TickInput } from "./state";

type TickPhase = (state: GameState, input: TickInput) => StepResult;

// The order matters: a phase sees what the previous ones did during the same tick.
const TICK_PHASES: TickPhase[] = [
  movePlayer,
  fireWeapon,
  // After shooting: the pot emptied during this tick starts refilling right away.
  reloadPot,
  throwBurger,
  advanceDuoTurn,
  moveEnemies,
  separateEnemies,
  // Before the new fires: a fire laid during this tick keeps its full duration for the following ticks.
  dissipateFireTrails,
  // After the pushing apart: the fire is laid where the chili really is.
  layFireTrails,
  // As with the chili's trail, the old fires go before the new one.
  dissipatePiliPiliFlames,
  layPiliPiliFlames,
  throwFireBalls,
  fireGuns,
  // Before the new patches: a patch sown during this tick keeps its full duration for the following ticks.
  dissipateSporePatches,
  sowSporePatches,
  moveShots,
  flyBurgers,
  moveEnemyShots,
  moveBigLeaves,
  // Before the guard, the lost leaves and the powers: they see the fire damage too.
  burnInPiliPiliFlames,
  callGuard,
  shedLeaves,
  unleashDefeatPowers,
  // Before the new puddles: a puddle left during this tick keeps its full duration for the following ticks.
  dissipateTartarePuddles,
  // Before the beaten ones leave the game: their position says where the puddles fall.
  leaveTartarePuddles,
  // Before the new clouds: a cloud let go during this tick is still where its onion is.
  moveOnionClouds,
  // Before the beaten ones leave the game: an onion beaten by the hit that takes its first layer lets go its cloud.
  releaseOnionClouds,
  // Before the beaten ones leave the game: a boss among them earns the player an upgrade.
  offerUpgrade,
  // Before the beaten ones leave the game: an object dropped during this tick keeps its full duration for the following
  // ticks.
  wearOffDrops,
  removeDefeatedEnemies,
  // Before picking up: a boost taken during this tick keeps its full duration for the following ticks.
  wearOffBoosts,
  pickUpDrops,
  hurtPlayer,
  breatheSpores,
  burnInFireTrails,
  advanceWaves,
  // After the wave: its enemies arrive on this very tick.
  admitWaitingEnemies,
  endGameWhenFull,
];

export const stepGame = (state: GameState, input: TickInput): StepResult => {
  if (state.isOver) {
    return { state, events: [] };
  }

  // The game is stopped until the player has chosen: only the choice starts it again.
  if (isAwaitingUpgrade(state)) {
    return { state: applyChosenUpgrade(state, input.chosenUpgrade), events: [] };
  }

  let result: StepResult = { state: { ...state, tick: state.tick + 1 }, events: [] };

  for (const phase of TICK_PHASES) {
    const next = phase(result.state, input);
    result = { state: next.state, events: [...result.events, ...next.events] };
  }

  return result;
};
