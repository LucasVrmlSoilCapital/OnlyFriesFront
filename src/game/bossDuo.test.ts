import { ENEMIES, KETCHUP, TICKS_PER_SECOND, UPGRADES, WAVES } from "./config";
import { EnemyKind, GameState, StepResult } from "./state";
import { IDLE, play, playWaveAt } from "./testGames";
import { isAwaitingUpgrade } from "./upgrades";

const center = { x: 500, y: 850 };

const duoWave = 15;

const bossesOf = (game: GameState) => game.enemies.filter((enemy) => ENEMIES[enemy.kind].isBoss);

// La vague 15 à son arrivée, avec une mascotte qui ne craint rien.
const gameWithDuo = (): GameState => {
  const { state } = playWaveAt(center, duoWave);

  return { ...state, player: { ...state.player, protectedTicks: 100_000 } };
};

// La partie avec les seuls boss de ces sortes, sans leur escorte.
const keepOnlyEnemiesOf = (game: GameState, kinds: EnemyKind[]): GameState => ({
  ...game,
  enemies: game.enemies.filter((enemy) => kinds.includes(enemy.kind)),
});

// Les attaques des boss visibles après un tick.
const attacksOf = ({ state, events }: StepResult): string[] => [
  ...state.enemyShots.map((shot) => shot.kind),
  ...state.bigLeaves.map(() => "big leaf"),
  ...state.enemies.filter((enemy) => enemy.dash?.phase === "dashing").map(() => "charge"),
  ...events.filter((event) => event.type === "bossLanded").map(() => "jump"),
];

const attacksSeenOver = (startingGame: GameState, ticks: number): Set<string> => {
  let game = startingGame;
  const attacks: string[] = [];

  for (let tick = 0; tick < ticks; tick++) {
    const step = play(game, 1);
    attacks.push(...attacksOf(step));
    game = step.state;
  }

  return new Set(attacks);
};

describe("the two bosses at wave 15", () => {
  test("arrive together, with the carrots", () => {
    const { state } = playWaveAt(center, duoWave);

    expect(state.enemies.map((enemy) => enemy.kind)).toEqual(["sprout", "endive", "carrot", "carrot", "carrot", "carrot"]);
  });

  test("are announced once", () => {
    const { events } = playWaveAt(center, duoWave);

    expect(events.filter((event) => event.type === "bossArrived")).toEqual([{ type: "bossArrived", wave: duoWave }]);
  });

  test("each have less life than alone at that wave", () => {
    const { state } = playWaveAt(center, duoWave);

    const [sprout, endive] = bossesOf(state);
    // Seuls à la vague 15, ils auraient trois fois leur vie de départ : 180 et 240. Dans le duo, 60 % de cela.
    expect([sprout.health, sprout.maxHealth]).toEqual([108, 108]);
    expect([endive.health, endive.maxHealth]).toEqual([144, 144]);
  });

  test("each use all their attacks", () => {
    const game = gameWithDuo();

    const attacks = attacksSeenOver(game, 40 * TICKS_PER_SECOND);

    expect(attacks).toEqual(new Set(["leaf", "jump", "bitterLeaf", "big leaf", "charge"]));
  });

  test("hold the next wave while one of them stands", () => {
    const game = keepOnlyEnemiesOf(gameWithDuo(), ["endive"]);

    const { state } = play(game, WAVES.pauseTicks);

    expect(state.waveNumber).toBe(duoWave);
  });

  test("let the next wave come once both are beaten", () => {
    const duo = keepOnlyEnemiesOf(gameWithDuo(), ["sprout", "endive"]);
    // Toutes les améliorations prises : aucun choix n'arrête la partie.
    const upgrades = { multiShot: 2, blast: 2, sprint: 2 };
    const game = { ...duo, upgrades, enemies: duo.enemies.map((boss) => ({ ...boss, health: 0 })) };

    const { state } = play(game, WAVES.pauseTicks);

    expect(bossesOf(state)).toEqual([]);
    expect(state.waveNumber).toBe(duoWave + 1);
  });
});

// Le duo sans escorte, les boss de ces sortes à un tir de leur fin, à côté de la mascotte.
const duoWithBossesAboutToFall = (fallingKinds: EnemyKind[]): GameState => {
  const game = keepOnlyEnemiesOf(gameWithDuo(), ["sprout", "endive"]);
  const enemies = game.enemies.map((boss) =>
    fallingKinds.includes(boss.kind)
      ? { ...boss, position: { x: center.x + 300, y: center.y }, health: KETCHUP.damage, hasCalledGuard: true, jump: null }
      : { ...boss, position: { x: 1800, y: 200 } },
  );

  return { ...game, enemies };
};

const shootEast = { ...IDLE, shootAt: { x: center.x + 300, y: center.y } };

describe("the upgrade after the duo", () => {
  test("is not offered while one of the two bosses stands", () => {
    const game = duoWithBossesAboutToFall(["sprout"]);

    const { state } = play(game, 60, shootEast);

    expect(bossesOf(state).map((boss) => boss.kind)).toEqual(["endive"]);
    expect(state.upgradeOfferTicks).toBeNull();
  });

  test("is offered once when the last of the two falls", () => {
    const gameWithOneBossLeft = play(duoWithBossesAboutToFall(["sprout"]), 5 * TICKS_PER_SECOND, shootEast).state;
    const lastBoss = { ...gameWithOneBossLeft.enemies[0], health: 0 };

    const gameAwaitingUpgrade = play({ ...gameWithOneBossLeft, enemies: [lastBoss] }, UPGRADES.offerDelayTicks + 1).state;
    const gameAfterUpgrade = play(gameAwaitingUpgrade, 1, { ...IDLE, chosenUpgrade: "sprint" }).state;
    const gameTenSecondsLater = play(gameAfterUpgrade, 10 * TICKS_PER_SECOND).state;

    expect(isAwaitingUpgrade(gameAwaitingUpgrade)).toBe(true);
    expect(gameTenSecondsLater.upgradeOfferTicks).toBeNull();
  });
});
