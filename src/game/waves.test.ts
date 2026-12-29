import { ENEMIES, MAP, TICKS_PER_SECOND, WAVES } from "./config";
import { createGame } from "./createGame";
import { isInSight } from "./sight";
import { EnemyKind, GameState, Point } from "./state";
import { play } from "./testGames";

const countOf = (game: GameState, kind: EnemyKind): number =>
  game.enemies.filter((enemy) => enemy.kind === kind).length;

const countByKind = (game: GameState) => {
  const broccoli = countOf(game, "broccoli");
  const carrot = countOf(game, "carrot");
  const corn = countOf(game, "corn");

  return { broccoli, carrot, corn };
};

const beatAllEnemies = (game: GameState): GameState => ({ ...game, enemies: [] });

const playUntilNextWave = (game: GameState) => play(beatAllEnemies(game), WAVES.pauseTicks);

const playerPositionsAcrossTheMap = () => {
  const ys = [20, 1000, 1980];

  return [200, 1000, 1800].flatMap((x) => ys.map((y) => ({ x, y })));
};

const seenArrivalsOfWaveTen = (seed: number, playerPosition: Point) => {
  const start = createGame(seed);
  const game = { ...start, waveNumber: 9, player: { ...start.player, position: playerPosition } };
  const { state } = play(game, WAVES.pauseTicks);

  return state.enemies.filter((enemy) => isInSight(enemy.position, playerPosition));
};

describe("waves", () => {
  test("the first wave arrives after a short pause", () => {
    const game = createGame(1);

    const before = play(game, WAVES.pauseTicks - 1);
    const { state, events } = play(before.state, 1);

    expect(before.state.enemies).toEqual([]);
    expect(events).toEqual([{ type: "waveStart", wave: 1 }]);
    expect(countByKind(state)).toEqual({ broccoli: 0, carrot: 4, corn: 0 });
  });

  test("enemies arrive on the edges of the map", () => {
    const { state } = play(createGame(1), WAVES.pauseTicks);

    expect(state.enemies).toHaveLength(4);
    for (const { kind, position } of state.enemies) {
      const toEdge = Math.min(position.x, position.y, MAP.width - position.x, MAP.height - position.y);
      expect(toEdge).toBeCloseTo(ENEMIES[kind].radius);
    }
  });

  test("no enemy arrives in the part of the map the player sees", () => {
    const seeds = [1, 2, 3, 4, 5];

    const seenArrivals = playerPositionsAcrossTheMap().flatMap((playerPosition) =>
      seeds.flatMap((seed) => seenArrivalsOfWaveTen(seed, playerPosition)),
    );

    expect(seenArrivals).toEqual([]);
  });

  test("no wave starts while an enemy remains, however long it takes", () => {
    const firstWave = play(createGame(1), WAVES.pauseTicks).state;
    const player = { ...firstWave.player, protectedTicks: 10_000 };

    const { state } = play({ ...firstWave, player, enemies: firstWave.enemies.slice(0, 1) }, 60 * TICKS_PER_SECOND);

    expect(state.waveNumber).toBe(1);
  });

  test("no wave starts while an enemy still waits for a place", () => {
    const start = createGame(1);
    const waitingEnemies = [{ kind: "carrot" as const, health: 2 }];

    const { state } = play({ ...start, waveNumber: 1, ticksBeforeNextWave: 1, waitingEnemies }, 1);

    expect(state.waveNumber).toBe(1);
  });

  test("the pause starts when the last enemy falls, not before", () => {
    const firstWave = play(createGame(1), WAVES.pauseTicks).state;
    const player = { ...firstWave.player, protectedTicks: 10_000 };
    const longFight = play({ ...firstWave, player }, 60 * TICKS_PER_SECOND).state;

    const justBeforeNextWave = play(beatAllEnemies(longFight), WAVES.pauseTicks - 1);
    const { state } = play(justBeforeNextWave.state, 1);

    expect(justBeforeNextWave.state.waveNumber).toBe(1);
    expect(state.waveNumber).toBe(2);
  });

  test("a short pause separates a beaten wave from the next one", () => {
    const firstWave = play(createGame(1), WAVES.pauseTicks).state;

    const { state } = play(beatAllEnemies(firstWave), WAVES.pauseTicks - 1);

    expect(state.enemies).toEqual([]);
    expect(state.waveNumber).toBe(1);
  });

  test("each wave brings more enemies, then the tougher kinds", () => {
    const first = play(createGame(1), WAVES.pauseTicks).state;

    const second = playUntilNextWave(first).state;
    const third = playUntilNextWave(second).state;

    expect(countByKind(second)).toEqual({ broccoli: 1, carrot: 5, corn: 0 });
    expect(countByKind(third)).toEqual({ broccoli: 1, carrot: 6, corn: 1 });
  });

  test("a late wave brings more enemies than the field holds at once", () => {
    const game = { ...createGame(1), waveNumber: 8 };

    const { state } = play(game, WAVES.pauseTicks);

    expect(state.enemies).toHaveLength(30);
    expect(state.waitingEnemies).toHaveLength(5);
  });
});
