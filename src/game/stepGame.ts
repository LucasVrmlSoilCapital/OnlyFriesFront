import { moveBigLeaves } from "./bigLeaf";
import { wearOffBoosts } from "./boosts";
import { advanceDuoTurn } from "./duoTurns";
import { flyBurgers, throwBurger } from "./burgers";
import { unleashDefeatPowers } from "./defeatPowers";
import { burnInFireTrails, dissipateFireTrails, layFireTrails } from "./fireTrails";
import { pickUpDrops, removeDefeatedEnemies } from "./drops";
import { fireGuns, moveEnemies } from "./enemies";
import { callGuard } from "./guard";
import { dissipateOnionClouds, leaveCloudsOfDefeatedOnions, recordOnionCloudGrowth, updateTears } from "./onionClouds";
import { movePlayer } from "./player";
import { reloadPot } from "./reload";
import { applyChosenUpgrade, isAwaitingUpgrade, offerUpgrade } from "./upgrades";
import { endGameWhenFull, hurtPlayer } from "./playerHits";
import { separateEnemies } from "./separation";
import { shedLeaves } from "./shedding";
import { moveEnemyShots, moveShots, shootKetchup } from "./shots";
import { breatheSpores, dissipateSporePatches, sowSporePatches } from "./sporePatches";
import { admitWaitingEnemies, advanceWaves } from "./waves";
import { GameState, StepResult, TickInput } from "./state";

type TickPhase = (state: GameState, input: TickInput) => StepResult;

// L'ordre compte : une phase voit ce que les précédentes ont fait pendant le même tick.
const TICK_PHASES: TickPhase[] = [
  movePlayer,
  shootKetchup,
  // Après le tir : la mascotte sortie d'un nuage pleure encore pendant exactement la durée de ses larmes.
  updateTears,
  // Après le tir : le pot vidé pendant ce tick commence à se recharger aussitôt.
  reloadPot,
  throwBurger,
  advanceDuoTurn,
  moveEnemies,
  separateEnemies,
  // Avant les nouveaux feux : un feu posé pendant ce tick garde toute sa durée pour les ticks suivants.
  dissipateFireTrails,
  // Après les bousculades : le feu est posé là où le piment se trouve vraiment.
  layFireTrails,
  fireGuns,
  // Avant les nouvelles plaques : une plaque semée pendant ce tick garde toute sa durée pour les ticks suivants.
  dissipateSporePatches,
  sowSporePatches,
  moveShots,
  flyBurgers,
  moveEnemyShots,
  moveBigLeaves,
  callGuard,
  shedLeaves,
  unleashDefeatPowers,
  // Avant les nouveaux nuages : un nuage né pendant ce tick garde toute sa durée pour les ticks suivants.
  dissipateOnionClouds,
  // Avant que les vaincus quittent la partie : un oignon battu laisse son nuage au sol.
  leaveCloudsOfDefeatedOnions,
  recordOnionCloudGrowth,
  // Avant que les vaincus quittent la partie : un boss parmi eux donne droit à une amélioration.
  offerUpgrade,
  removeDefeatedEnemies,
  // Avant le ramassage : un bonus pris pendant ce tick garde toute sa durée pour les ticks suivants.
  wearOffBoosts,
  pickUpDrops,
  hurtPlayer,
  breatheSpores,
  burnInFireTrails,
  advanceWaves,
  // Après la vague : ses ennemis arrivent dès ce tick.
  admitWaitingEnemies,
  endGameWhenFull,
];

export const stepGame = (state: GameState, input: TickInput): StepResult => {
  if (state.isOver) {
    return { state, events: [] };
  }

  // La partie est arrêtée tant que le joueur n'a pas choisi : seul son choix la fait repartir.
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
