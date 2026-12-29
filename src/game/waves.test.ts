import { ENEMIES, MAP, WAVES } from "./config";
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

  test("the next wave comes after a fixed time, even when enemies remain", () => {
    const firstWave = play(createGame(1), WAVES.pauseTicks).state;
    const unharmed = { ...firstWave, player: { ...firstWave.player, protectedTicks: 2 * WAVES.intervalTicks } };

    const before = play(unharmed, WAVES.intervalTicks - 1);
    const { state, events } = play(before.state, 1);

    expect(before.state.waveNumber).toBe(1);
    expect(events).toContainEqual({ type: "waveStart", wave: 2 });
    expect(state.enemies.slice(0, 4).map((enemy) => enemy.id)).toEqual(firstWave.enemies.map((enemy) => enemy.id));
    expect(state.enemies.length).toBeGreaterThan(4);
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

    expect(countByKind(second)).toEqual({ broccoli: 1, carrot: 6, corn: 0 });
    expect(countByKind(third)).toEqual({ broccoli: 2, carrot: 8, corn: 1 });
  });
});
