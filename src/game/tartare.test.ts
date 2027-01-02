import { BOOSTS, ENEMIES, PLAYER, TICKS_PER_SECOND, TOMATO_SEED, WAVES } from "./config";
import { addEnemy, gameWithPlayerAt, gameWithUpgrades, IDLE, play } from "./testGames";
import { EnemyKind, GameState, Point } from "./state";

const center = { x: 500, y: 500 };
const east = { x: 800, y: 500 };

/** The mascot with the tartare and a vegetable down at `position`, with no wave coming for a long time. */
const gameWithBeatenEnemy = (kind: EnemyKind, position: Point): GameState => {
  const start = gameWithUpgrades({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, { tartare: 1 });
  const game = addEnemy(start, kind, position);

  return { ...game, enemies: [{ ...game.enemies[0], health: 0 }] };
};

/** The game with a vegetable in the middle of a puddle, east of the mascot, with no wave coming for a long time. */
const gameWithEnemyInPuddle = (kind: EnemyKind): GameState => {
  const game = addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, kind, east);

  return { ...game, tartarePuddles: [{ id: 100, position: east, ticksLeft: 3 * TICKS_PER_SECOND }] };
};

const walkedWestIn = (start: GameState, ticks: number): number => start.enemies[0].position.x - play(start, ticks).state.enemies[0].position.x;

describe("the tartare", () => {
  test("makes a beaten vegetable leave a puddle where it fell", () => {
    const { state, events } = play(gameWithBeatenEnemy("carrot", east), 1);

    const fallenAt = events.flatMap((event) => (event.type === "enemyDefeated" ? [event.position] : []));
    expect(state.tartarePuddles.map((puddle) => puddle.position)).toEqual(fallenAt);
    expect(fallenAt).toHaveLength(1);
  });

  test("makes a beaten boss leave no puddle", () => {
    const { state, events } = play(gameWithBeatenEnemy("sprout", east), 1);

    expect(events.map((event) => event.type)).toContain("enemyDefeated");
    expect(state.tartarePuddles).toEqual([]);
  });

  test("keeps a puddle 3 s", () => {
    const gameWithNewPuddle = play(gameWithBeatenEnemy("carrot", east), 1).state;

    const stillThere = play(gameWithNewPuddle, 3 * TICKS_PER_SECOND - 1).state;
    const { state } = play(stillThere, 1);

    expect(stillThere.tartarePuddles).toHaveLength(1);
    expect(state.tartarePuddles).toEqual([]);
  });

  test("slows a vegetable that walks in a puddle as much as the mayonnaise does", () => {
    const game = gameWithEnemyInPuddle("carrot");

    const walked = walkedWestIn(game, 10);

    expect(walked).toBeCloseTo(10 * ENEMIES.carrot.speed * BOOSTS.mayo.enemySpeedFactor);
  });

  test("does not slow a vegetable that walks outside the puddles", () => {
    const gameWithCarrot = addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "carrot", east);
    const game = { ...gameWithCarrot, tartarePuddles: [{ id: 100, position: { x: east.x, y: 900 }, ticksLeft: 3 * TICKS_PER_SECOND }] };

    const walked = walkedWestIn(game, 10);

    expect(walked).toBeCloseTo(10 * ENEMIES.carrot.speed);
  });

  test("does not slow a boss that walks in a puddle", () => {
    const game = gameWithEnemyInPuddle("sprout");

    const walked = walkedWestIn(game, 10);

    expect(walked).toBeCloseTo(10 * ENEMIES.sprout.speed);
  });

  test("does not slow Bintje", () => {
    const game = { ...gameWithPlayerAt(center), tartarePuddles: [{ id: 100, position: center, ticksLeft: 3 * TICKS_PER_SECOND }] };

    const { state } = play(game, 10, { ...IDLE, move: { x: 1, y: 0 } });

    expect(state.player.position.x).toBeCloseTo(center.x + 10 * PLAYER.speed);
  });

  test("slows a vegetable under the mayonnaise no more than the mayonnaise alone", () => {
    const game = { ...gameWithEnemyInPuddle("carrot"), boostTicks: { mayo: 3 * TICKS_PER_SECOND, samurai: 0 } };

    const walked = walkedWestIn(game, 10);

    expect(walked).toBeCloseTo(10 * ENEMIES.carrot.speed * BOOSTS.mayo.enemySpeedFactor);
  });

  test("leaves no puddle without the upgrade", () => {
    const withoutTartare = gameWithUpgrades(gameWithBeatenEnemy("carrot", east), { tartare: 0 });

    const { state, events } = play(withoutTartare, 1);

    expect(events.map((event) => event.type)).toContain("enemyDefeated");
    expect(state.tartarePuddles).toEqual([]);
  });

  // The seeds of the beaten tomato die out in flight.
  test("leaves no puddle where a piece thrown by a vegetable ends", () => {
    const gameAfterTomatoBurst = play(gameWithBeatenEnemy("tomato", east), 1).state;

    const { state } = play(gameAfterTomatoBurst, TOMATO_SEED.reachTicks);

    expect(gameAfterTomatoBurst.enemyShots).not.toEqual([]);
    expect(state.enemyShots).toEqual([]);
    expect(state.tartarePuddles).toHaveLength(1);
  });

  test("does not count its puddles in the limit of vegetables alive at once", () => {
    const puddles = Array.from({ length: 60 }, (_, index) => ({ id: 100 + index, position: east, ticksLeft: 3 * TICKS_PER_SECOND }));
    const waitingEnemies = new Array(WAVES.aliveLimit + 5).fill({ kind: "carrot", health: 2 });
    const game = { ...gameWithUpgrades(gameWithPlayerAt(center), { tartare: 1 }), waveNumber: 1, waitingEnemies, tartarePuddles: puddles };

    const { state } = play(game, 1);

    expect(state.enemies).toHaveLength(WAVES.aliveLimit);
    expect(state.tartarePuddles).toHaveLength(60);
  });
});
