import { ENEMIES, MAP, WAVES } from "./config";
import { createGame } from "./createGame";
import { distanceBetween } from "./geometry";
import { isInSight } from "./sight";
import { EnemyKind, GameState, Point, WaitingEnemy } from "./state";
import { kindsAtWave, play } from "./testGames";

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

// Quatorze cosses quand la carte n'en tient que treize : la dernière attend. La mascotte ne craint rien.
const gameWithOnePodWaiting = (): GameState => {
  const pods: WaitingEnemy[] = new Array(14).fill({ kind: "peapod", health: 4 });
  const start = createGame(1);
  const player = { ...start.player, protectedTicks: 10_000 };

  return play({ ...start, player, waveNumber: 1, waitingEnemies: pods }, 1).state;
};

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

    const justBeforeNextWave = play(unharmed, WAVES.intervalTicks - 1);
    const { state, events } = play(justBeforeNextWave.state, 1);

    expect(justBeforeNextWave.state.waveNumber).toBe(1);
    expect(events).toContainEqual({ type: "waveStart", wave: 2 });
    expect(state.enemies.slice(0, 4).map((enemy) => enemy.id)).toEqual(firstWave.enemies.map((enemy) => enemy.id));
    expect(state.enemies.length).toBeGreaterThan(4);
  });

  test("the enemies of a wave reach a mascot in the middle before the next one comes", () => {
    const start = createGame(1);
    const player = { ...start.player, protectedTicks: 10_000 };
    const game = { ...start, waveNumber: 1, player };

    const { state } = play(game, WAVES.pauseTicks + WAVES.intervalTicks - 1);

    const farthest = Math.max(...state.enemies.map((enemy) => distanceBetween(player.position, enemy.position)));
    expect(state.waveNumber).toBe(2);
    expect(farthest).toBeLessThan(150);
  });

  test("no wave starts while enemies still wait for a place on the map", () => {
    const game = gameWithOnePodWaiting();

    const { state } = play(game, 2 * WAVES.intervalTicks);

    expect(state.waitingEnemies).toHaveLength(1);
    expect(state.waveNumber).toBe(1);
  });

  test("the time before the next wave counts from the arrival of the last enemy of the wave", () => {
    const gameWithPodStillWaiting = play(gameWithOnePodWaiting(), WAVES.intervalTicks).state;
    const lastPodArrives = play({ ...gameWithPodStillWaiting, enemies: gameWithPodStillWaiting.enemies.slice(1) }, 1).state;

    const justBeforeNextWave = play(lastPodArrives, WAVES.intervalTicks - 1);
    const { state } = play(justBeforeNextWave.state, 1);

    expect(lastPodArrives.waitingEnemies).toEqual([]);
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

  test("the number of enemies grows slowly: a late wave still fits on the field", () => {
    expect(kindsAtWave(9)).toHaveLength(25);
  });
});
