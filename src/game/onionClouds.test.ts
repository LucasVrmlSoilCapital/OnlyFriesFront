import { CORN_KERNEL, ENEMIES, KETCHUP, ONION_CLOUD, ONION_LAYERS, PLAYER } from "./config";
import { GameState, Point, Shot } from "./state";
import { addEnemy, gameWithPlayerAt, IDLE, movePlayerTo, play } from "./testGames";

const center = { x: 500, y: 500 };
const east = { x: 900, y: 500 };
const layerHealth = ENEMIES.onion.health / ONION_LAYERS.count;

const gameWithOnionAt = (health: number): GameState => {
  const start = addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "onion", east);

  return { ...start, enemies: [{ ...start.enemies[0], health }] };
};

describe("the onion's crying cloud", () => {
  test("appears where an onion stands when it loses a layer", () => {
    const game = gameWithOnionAt(2 * layerHealth);

    const { state } = play(game, 1);

    expect(state.onionClouds).toEqual([expect.objectContaining({ position: state.enemies[0].position, ticksLeft: ONION_CLOUD.ticks })]);
  });

  test("is announced when it appears", () => {
    const game = gameWithOnionAt(2 * layerHealth);

    const { state, events } = play(game, 1);

    expect(events).toEqual([{ type: "onionCloudReleased", position: state.onionClouds[0].position }]);
  });

  test("appears where an onion dies", () => {
    const start = gameWithOnionAt(layerHealth);
    const onItsLastLayer = play(start, 1).state;
    const dying = { ...onItsLastLayer, onionClouds: [], enemies: [{ ...onItsLastLayer.enemies[0], health: 0 }] };

    const { state } = play(dying, 1);

    expect(state.enemies).toEqual([]);
    expect(state.onionClouds).toHaveLength(1);
  });

  test("appears once for each layer lost", () => {
    const game = gameWithOnionAt(2 * layerHealth);

    const { state } = play(game, 30);

    expect(state.onionClouds).toHaveLength(1);
  });

  test("is gone once its time is over", () => {
    const born = play(gameWithOnionAt(2 * layerHealth), 1).state;

    const beforeTheEnd = play(born, ONION_CLOUD.ticks - 1).state;
    const atTheEnd = play(beforeTheEnd, 1).state;

    expect(beforeTheEnd.onionClouds).toHaveLength(1);
    expect(atTheEnd.onionClouds).toEqual([]);
  });
});

const gameInClouds = (positions: Point[]): GameState => {
  const game = gameWithPlayerAt(center);
  const onionClouds = positions.map((position, index) => ({ id: 100 + index, position, ticksLeft: ONION_CLOUD.ticks }));

  return { ...game, ticksBeforeNextWave: 10_000, onionClouds };
};

// L'écart d'un tir à la visée plein est, en part de la distance parcourue.
const deviationOf = ({ velocity }: Shot) => velocity.y / velocity.x;

/** L'écart de chaque tir de `count` tirs vers l'est. */
const deviationsOfShotsEast = (start: GameState, count: number, { isAutoShot }: { isAutoShot: boolean }): number[] => {
  let game = start;

  return Array.from({ length: count }, () => {
    const ready = { ...game, shots: [], player: { ...game.player, ketchupCooldownTicks: 0, shotsLeft: KETCHUP.potSize } };
    game = play(ready, 1, { ...IDLE, shootAt: east, isAutoShot }).state;

    return deviationOf(game.shots[0]);
  });
};

describe("ketchup shot from inside a cloud", () => {
  test.each([
    { trigger: "a click", isAutoShot: false },
    { trigger: "the automatic shooting", isAutoShot: true },
  ])("leaves off the aim, up to the scatter on either side, by $trigger", ({ isAutoShot }) => {
    const game = gameInClouds([center]);

    const deviations = deviationsOfShotsEast(game, 200, { isAutoShot });

    expect(Math.max(...deviations.map(Math.abs))).toBeLessThanOrEqual(ONION_CLOUD.scatter);
    expect(Math.min(...deviations)).toBeLessThan(-0.8 * ONION_CLOUD.scatter);
    expect(Math.max(...deviations)).toBeGreaterThan(0.8 * ONION_CLOUD.scatter);
  });

  test("flies as fast as an aimed one", () => {
    const game = gameInClouds([center]);

    const { state } = play(game, 1, { ...IDLE, shootAt: east });

    const { x, y } = state.shots[0].velocity;
    expect(Math.sqrt(x * x + y * y)).toBeCloseTo(KETCHUP.speed);
  });

  test("has its own angle for each jet of a multiple shot", () => {
    const inCloud = gameInClouds([center]);
    const game = { ...inCloud, upgrades: { ...inCloud.upgrades, multiShot: 2 } };

    const { state } = play(game, 1, { ...IDLE, shootAt: east });

    expect(new Set(state.shots.map(deviationOf)).size).toBe(3);
  });

  test("scatters no more with several clouds than with one", () => {
    const deviationsInOneCloud = deviationsOfShotsEast(gameInClouds([center]), 50, { isAutoShot: false });
    const deviationsInThreeClouds = deviationsOfShotsEast(gameInClouds([center, center, center]), 50, { isAutoShot: false });

    expect(deviationsInThreeClouds).toEqual(deviationsInOneCloud);
  });
});

describe("a ketchup shot as Bintje enters or leaves a cloud", () => {
  const edgeOfReach = center.x + ONION_CLOUD.radius + PLAYER.radius;

  test("scatters as soon as Bintje touches the cloud", () => {
    const game = gameInClouds([{ x: edgeOfReach, y: center.y }]);

    const { state } = play(game, 1, { ...IDLE, shootAt: east });

    expect(state.shots[0].velocity.y).not.toBe(0);
  });

  test("flies exactly where she aims just past the cloud", () => {
    const game = gameInClouds([{ x: edgeOfReach + 1, y: center.y }]);

    const { state } = play(game, 1, { ...IDLE, shootAt: east });

    expect(state.shots[0].velocity).toEqual({ x: KETCHUP.speed, y: 0 });
    expect(state.randomState).toBe(game.randomState);
  });

  test("is exact again at once when she leaves a cloud", () => {
    const inCloud = play(gameInClouds([center]), 1, { ...IDLE, shootAt: east }).state;
    const ready = { ...inCloud, shots: [], player: { ...inCloud.player, ketchupCooldownTicks: 0 } };
    const outOfCloud = movePlayerTo(ready, { x: center.x, y: 800 });

    const { state } = play(outOfCloud, 1, { ...IDLE, shootAt: { x: 900, y: 800 } });

    expect(state.shots[0].velocity).toEqual({ x: KETCHUP.speed, y: 0 });
  });
});

test("a cloud changes nothing for Bintje's walk, her burgers, the vegetables or their shots", () => {
  const kernel = { id: 90, kind: "kernel" as const, position: { x: 700, y: 500 }, velocity: { x: -CORN_KERNEL.speed, y: 0 } };
  const withoutCloud = { ...addEnemy(gameInClouds([]), "carrot", { x: 600, y: 500 }), enemyShots: [kernel] };
  const withCloud = { ...withoutCloud, onionClouds: gameInClouds([center]).onionClouds };
  const input = { ...IDLE, move: { x: 1 as const, y: 0 as const }, throwAt: { x: 600, y: 500 } };

  const clear = play(withoutCloud, 60, input);
  const clouded = play(withCloud, 60, input);

  expect({ ...clouded.state, onionClouds: [] }).toEqual(clear.state);
  expect(clouded.events).toEqual(clear.events);
});
