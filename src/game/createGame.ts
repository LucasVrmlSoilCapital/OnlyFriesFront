import { KETCHUP, MAP, PLAYER, SPRINT, WAVES } from "./config";
import { GameState } from "./state";

export const createGame = (seed: number): GameState => ({
  tick: 0,
  randomState: seed,
  waveNumber: 0,
  ticksBeforeNextWave: WAVES.pauseTicks,
  nextId: 1,
  player: {
    position: { x: MAP.width / 2, y: MAP.height / 2 },
    ketchupCooldownTicks: 0,
    shotsLeft: KETCHUP.potSize,
    reloadTicksLeft: 0,
    burgerCooldownTicks: 0,
    burgerCount: PLAYER.startingBurgers,
    vitamins: 0,
    protectedTicks: 0,
    sprintGauge: SPRINT.refillTicks,
  },
  enemies: [],
  waitingEnemies: [],
  shots: [],
  enemyShots: [],
  bigLeaves: [],
  duoTurn: null,
  thrownBurgers: [],
  drops: [],
  boostTicks: { mayo: 0, samurai: 0 },
  upgrades: { multiShot: 0, blast: 0, sprint: 0 },
  upgradeOfferTicks: null,
  cholesterolScore: 0,
  isOver: false,
});
