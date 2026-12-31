import { BURGER, CORN_KERNEL, ENEMIES, KETCHUP, MAP, ONION_CLOUD, ONION_LAYERS, PLAYER, TICKS_PER_SECOND } from "./config";
import { distanceBetween } from "./geometry";
import { FlyingOnionCloud, GameState, OnionCloud, Point, Shot } from "./state";
import { addEnemy, gameWithPlayerAt, IDLE, movePlayerTo, play } from "./testGames";

const center = { x: 500, y: 500 };
const east = { x: 900, y: 500 };
const layerHealth = ENEMIES.onion.health / ONION_LAYERS.count;

const gameWithOnionAt = (health: number): GameState => {
  const start = addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "onion", east);

  return { ...start, enemies: [{ ...start.enemies[0], health }] };
};

describe("an onion that loses a layer", () => {
  test("lets go of one cloud where it stands", () => {
    const game = gameWithOnionAt(2 * layerHealth);

    const { state, events } = play(game, 1);

    const { position } = state.enemies[0];
    expect(state.onionClouds).toEqual([expect.objectContaining({ phase: "flying", position })]);
    expect(events).toEqual([{ type: "onionCloudReleased", position }]);
  });

  test("lets go of no other cloud until its next layer is lost", () => {
    const released = play(gameWithOnionAt(2 * layerHealth), 1).state;

    const { events } = play(released, 30);

    expect(events).toEqual([]);
  });

  test("lets go of another cloud at its next layer", () => {
    const released = play(gameWithOnionAt(2 * layerHealth), 1).state;
    const peeledAgain = { ...released, enemies: [{ ...released.enemies[0], health: layerHealth }] };

    const { events } = play(peeledAgain, 1);

    expect(events.map((event) => event.type)).toEqual(["onionCloudReleased"]);
  });

  test("lets go of one cloud for two layers lost at once", () => {
    const game = gameWithOnionAt(layerHealth);

    const { state } = play(game, 1);

    expect(state.onionClouds).toHaveLength(1);
  });
});

describe("an onion that dies", () => {
  test("lets go of a cloud where it stood", () => {
    const released = play(gameWithOnionAt(layerHealth), 1).state;
    const dyingOnion = { ...released.enemies[0], health: 0 };
    const gameWithDyingOnion = { ...released, enemies: [dyingOnion], onionClouds: [] };

    const { state } = play(gameWithDyingOnion, 1);

    expect(state.enemies).toEqual([]);
    expect(state.onionClouds).toEqual([expect.objectContaining({ phase: "flying" })]);
    // Un nuage en vol, comme vérifié à la ligne du dessus, a une place.
    const [cloud] = state.onionClouds as FlyingOnionCloud[];
    // Le légume fait encore son dernier pas pendant le tick de sa mort.
    expect(distanceBetween(cloud.position, dyingOnion.position)).toBeLessThan(5);
  });

  test("lets go of one cloud when it is killed whole", () => {
    const game = gameWithOnionAt(0);

    const { state } = play(game, 1);

    expect(state.enemies).toEqual([]);
    expect(state.onionClouds).toHaveLength(1);
  });
});

const gameWithFlyingCloud = (position: Point): GameState => ({
  ...gameWithPlayerAt(center),
  ticksBeforeNextWave: 10_000,
  onionClouds: [{ id: 100, phase: "flying", position }],
});

describe("a flying cloud", () => {
  test("moves 8.5 per tick toward Bintje", () => {
    const game = gameWithFlyingCloud(east);

    const { state } = play(game, 10);

    expect(state.onionClouds).toEqual([{ id: 100, phase: "flying", position: { x: east.x - 85, y: east.y } }]);
  });

  test("follows her as she moves", () => {
    const game = movePlayerTo(gameWithFlyingCloud(east), { x: east.x, y: 900 });

    const { state } = play(game, 1);

    expect(state.onionClouds).toEqual([{ id: 100, phase: "flying", position: { x: east.x, y: east.y + 8.5 } }]);
  });

  test("flies as fast at a late wave with mayonnaise on the vegetables", () => {
    const early = gameWithFlyingCloud(east);
    const game = { ...early, waveNumber: 20, boostTicks: { ...early.boostTicks, mayo: 600 } };

    const { state } = play(game, 10);

    expect(state.onionClouds).toEqual([expect.objectContaining({ position: { x: east.x - 85, y: east.y } })]);
  });

  test("flies through a prop", () => {
    const prop = MAP.props[0];
    const gameWithCloudOnProp = movePlayerTo(gameWithFlyingCloud(prop.position), { x: prop.position.x - 300, y: prop.position.y });

    const { state } = play(gameWithCloudOnProp, 1);

    expect(state.onionClouds).toEqual([expect.objectContaining({ position: { x: prop.position.x - 8.5, y: prop.position.y } })]);
  });

  test("flies through a vegetable", () => {
    // La carotte est là où le pas du nuage le mène.
    const game = addEnemy(gameWithFlyingCloud(east), "carrot", { x: east.x - 8.5, y: east.y });

    const { state } = play(game, 1);

    expect(state.onionClouds).toEqual([expect.objectContaining({ position: { x: east.x - 8.5, y: east.y } })]);
  });

  test("flies through a jet and a burger", () => {
    const withFlyingCloud = gameWithFlyingCloud(east);
    // Après son pas, la giclée est là d'où part le nuage.
    const jet = { id: 200, position: { x: east.x + KETCHUP.speed, y: east.y }, velocity: { x: -KETCHUP.speed, y: 0 } };
    const burger = { id: 201, thrownFrom: center, target: east, ticksLeft: 1, blastRadius: BURGER.blastRadius };
    const game = { ...withFlyingCloud, shots: [jet], thrownBurgers: [burger] };

    const { state } = play(game, 1);

    expect(state.onionClouds).toEqual([expect.objectContaining({ position: { x: east.x - 8.5, y: east.y } })]);
  });
});

const touchingDistance = PLAYER.radius;

describe("a cloud that reaches Bintje", () => {
  test("sticks on her for 3 s once it touches her", () => {
    const game = gameWithFlyingCloud({ x: center.x + touchingDistance + 8.5, y: center.y });

    const { state, events } = play(game, 1);

    expect(state.onionClouds).toEqual([{ id: 100, phase: "stuck", ticksLeft: 3 * TICKS_PER_SECOND }]);
    expect(events).toEqual([{ type: "onionCloudCaughtPlayer", position: center }]);
  });

  test("still flies when it stops just short of her", () => {
    const game = gameWithFlyingCloud({ x: center.x + touchingDistance + 8.5 + 1, y: center.y });

    const { state } = play(game, 1);

    expect(state.onionClouds).toEqual([expect.objectContaining({ phase: "flying" })]);
  });

  test("catches her even while she sprints away", () => {
    const game = gameWithFlyingCloud({ x: center.x - 100, y: center.y });
    const sprintingEast = { ...IDLE, move: { x: 1 as const, y: 0 as const }, isSprintKeyHeld: true };

    const { events } = play(game, 100, sprintingEast);

    expect(events.map((event) => event.type)).toContain("onionCloudCaughtPlayer");
  });

  test("leaves her after 3 s", () => {
    const caught = play(gameWithFlyingCloud(center), 1).state;

    const beforeTheEnd = play(caught, 3 * TICKS_PER_SECOND - 1).state;
    const atTheEnd = play(beforeTheEnd, 1).state;

    expect(beforeTheEnd.onionClouds).toHaveLength(1);
    expect(atTheEnd.onionClouds).toEqual([]);
  });
});

const gameWithCloudsOnHer = (ticksLeftByCloud: number[]): GameState => {
  const onionClouds = ticksLeftByCloud.map((ticksLeft, index) => ({ id: 100 + index, phase: "stuck" as const, ticksLeft }));

  return { ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000, onionClouds };
};

const fullStuckTicks = 3 * TICKS_PER_SECOND;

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

const playShootingEast = (game: GameState) => play(game, 1, { ...IDLE, shootAt: east }).state;

describe("ketchup shot with a cloud on Bintje", () => {
  test.each([
    { trigger: "a click", isAutoShot: false },
    { trigger: "the automatic shooting", isAutoShot: true },
  ])("leaves off the aim, up to the scatter on either side, by $trigger", ({ isAutoShot }) => {
    const game = gameWithCloudsOnHer([10_000]);

    const deviations = deviationsOfShotsEast(game, 200, { isAutoShot });

    expect(Math.max(...deviations.map(Math.abs))).toBeLessThanOrEqual(ONION_CLOUD.scatter);
    expect(Math.min(...deviations)).toBeLessThan(-0.8 * ONION_CLOUD.scatter);
    expect(Math.max(...deviations)).toBeGreaterThan(0.8 * ONION_CLOUD.scatter);
  });

  test("flies as fast as an aimed one", () => {
    const game = gameWithCloudsOnHer([fullStuckTicks]);

    const state = playShootingEast(game);

    const { x, y } = state.shots[0].velocity;
    expect(Math.sqrt(x * x + y * y)).toBeCloseTo(KETCHUP.speed);
  });

  test("has its own angle for each jet of a multiple shot", () => {
    const clouded = gameWithCloudsOnHer([fullStuckTicks]);
    const game = { ...clouded, upgrades: { ...clouded.upgrades, multiShot: 2 } };

    const state = playShootingEast(game);

    expect(new Set(state.shots.map(deviationOf)).size).toBe(3);
  });

  test("scatters no more with several clouds than with one", () => {
    const deviationsWithOneCloud = deviationsOfShotsEast(gameWithCloudsOnHer([10_000]), 50, { isAutoShot: false });
    const deviationsWithThreeClouds = deviationsOfShotsEast(gameWithCloudsOnHer([10_000, 10_000, 10_000]), 50, { isAutoShot: false });

    expect(deviationsWithThreeClouds).toEqual(deviationsWithOneCloud);
  });

  test("flies exactly where she aims while the cloud is still flying", () => {
    const game = gameWithFlyingCloud(east);

    const state = playShootingEast(game);

    expect(state.shots[0].velocity).toEqual({ x: KETCHUP.speed, y: 0 });
    expect(state.randomState).toBe(game.randomState);
  });

  test("flies exactly where she aims once her last cloud is gone", () => {
    const withTwoClouds = gameWithCloudsOnHer([10, 30]);
    const oneCloudGone = play(withTwoClouds, 10).state;
    const bothGone = play(withTwoClouds, 30).state;

    const stillClouded = playShootingEast(oneCloudGone);
    const clear = playShootingEast(bothGone);

    expect(stillClouded.shots[0].velocity.y).not.toBe(0);
    expect(clear.shots[0].velocity).toEqual({ x: KETCHUP.speed, y: 0 });
  });
});

test("a cloud hurts nobody and slows nobody, flying or on her", () => {
  const kernel = { id: 90, kind: "kernel" as const, position: { x: 700, y: 500 }, velocity: { x: -CORN_KERNEL.speed, y: 0 } };
  const withoutCloud = { ...addEnemy(gameWithCloudsOnHer([]), "carrot", { x: 600, y: 500 }), enemyShots: [kernel] };
  const clouds: OnionCloud[] = [
    { id: 100, phase: "stuck", ticksLeft: fullStuckTicks },
    { id: 101, phase: "flying", position: east },
  ];
  const withClouds = { ...withoutCloud, onionClouds: clouds };
  const input = { ...IDLE, move: { x: 1 as const, y: 0 as const }, throwAt: { x: 600, y: 500 } };

  const clear = play(withoutCloud, 60, input);
  const clouded = play(withClouds, 60, input);

  // Seuls les nuages diffèrent.
  expect({ ...clouded.state, onionClouds: [] }).toEqual(clear.state);
  expect(clouded.events.filter((event) => event.type !== "onionCloudCaughtPlayer")).toEqual(clear.events);
});
