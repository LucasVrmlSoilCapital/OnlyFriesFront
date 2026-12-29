import { ENEMIES, MAP, WAVES } from "./config";
import { createGame } from "./createGame";
import { distanceBetween } from "./geometry";
import { EnemyKind, GameState } from "./state";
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

  test("an enemy does not arrive on top of a player who stands on an edge", () => {
    const start = createGame(1);
    const onTheEdge = { x: 500, y: 20 };
    const game = { ...start, player: { ...start.player, position: onTheEdge } };

    const { state } = play({ ...game, waveNumber: 9 }, WAVES.pauseTicks);

    expect(state.waveNumber).toBe(10);
    const distances = state.enemies.map((enemy) => distanceBetween(enemy.position, onTheEdge));
    expect(Math.min(...distances)).toBeGreaterThanOrEqual(WAVES.minimumSpawnDistance);
  });

  test("the next wave waits until the previous one is beaten", () => {
    const firstWave = play(createGame(1), WAVES.pauseTicks).state;
    const oneLeft = { ...firstWave, enemies: firstWave.enemies.slice(0, 1) };

    const { state } = play(oneLeft, 2 * WAVES.pauseTicks);

    expect(state.waveNumber).toBe(1);
    expect(state.enemies).toHaveLength(1);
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
