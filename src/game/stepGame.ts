import { wearOffBoosts } from "./boosts";
import { flyBurgers, throwBurger } from "./burgers";
import { unleashDefeatPowers } from "./defeatPowers";
import { pickUpDrops, removeDefeatedEnemies } from "./drops";
import { fireGuns, moveEnemies } from "./enemies";
import { movePlayer } from "./player";
import { endGameWhenFull, hurtPlayer } from "./playerHits";
import { separateEnemies } from "./separation";
import { moveEnemyShots, moveShots, shootKetchup } from "./shots";
import { admitWaitingEnemies, advanceWaves, sendEscort } from "./waves";
import { GameState, StepResult, TickInput } from "./state";

type TickPhase = (state: GameState, input: TickInput) => StepResult;

// L'ordre compte : une phase voit ce que les précédentes ont fait pendant le même tick.
const TICK_PHASES: TickPhase[] = [
  movePlayer,
  shootKetchup,
  throwBurger,
  moveEnemies,
  separateEnemies,
  fireGuns,
  moveShots,
  flyBurgers,
  moveEnemyShots,
  unleashDefeatPowers,
  removeDefeatedEnemies,
  // Avant le ramassage : un bonus pris pendant ce tick garde toute sa durée pour les suivants.
  wearOffBoosts,
  pickUpDrops,
  hurtPlayer,
  // Avant la vague : des carottes qui attendent une place la retardent.
  sendEscort,
  advanceWaves,
  // Après la vague : ses ennemis arrivent dès ce tick.
  admitWaitingEnemies,
  endGameWhenFull,
];

export const stepGame = (state: GameState, input: TickInput): StepResult => {
  if (state.isOver) {
    return { state, events: [] };
  }

  let result: StepResult = { state: { ...state, tick: state.tick + 1 }, events: [] };

  for (const phase of TICK_PHASES) {
    const next = phase(result.state, input);
    result = { state: next.state, events: [...result.events, ...next.events] };
  }

  return result;
};
