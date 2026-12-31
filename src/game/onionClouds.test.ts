import { CORN_KERNEL, ENEMIES, KETCHUP, ONION_CLOUD, ONION_LAYERS, PLAYER, TICKS_PER_SECOND } from "./config";
import { distanceBetween } from "./geometry";
import { carriedOnionCloudsOf, isCrying } from "./onionClouds";
import { GameState, Point, Shot } from "./state";
import { addEnemy, gameWithPlayerAt, IDLE, movePlayerTo, play } from "./testGames";

const center = { x: 500, y: 500 };
const east = { x: 900, y: 500 };
const groundCloudRadius = 90;
const layerHealth = ENEMIES.onion.health / ONION_LAYERS.count;

const gameWithOnionAt = (health: number): GameState => {
  const start = addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "onion", east);

  return { ...start, enemies: [{ ...start.enemies[0], health }] };
};

// Un oignon à sa dernière couche, qui porte son nuage, et meurt au prochain tick.
const onionAboutToDie = (): GameState => {
  const carrying = play(gameWithOnionAt(layerHealth), 1).state;

  return { ...carrying, enemies: [{ ...carrying.enemies[0], health: 0 }] };
};

describe("the cloud an onion carries", () => {
  test("is none while the onion is whole", () => {
    const game = gameWithOnionAt(ENEMIES.onion.health);

    const { state } = play(game, 1);

    expect(carriedOnionCloudsOf(state.enemies)).toEqual([]);
  });

  test("is born at its first layer lost, with a radius of 70", () => {
    const game = gameWithOnionAt(2 * layerHealth);

    const { state } = play(game, 1);

    expect(carriedOnionCloudsOf(state.enemies)).toEqual([expect.objectContaining({ radius: 70 })]);
  });

  test("grows to a radius of 100 at its second layer lost", () => {
    const game = gameWithOnionAt(layerHealth);

    const { state } = play(game, 1);

    expect(carriedOnionCloudsOf(state.enemies)).toEqual([expect.objectContaining({ radius: 100 })]);
  });

  test("moves with the onion", () => {
    const born = play(gameWithOnionAt(2 * layerHealth), 1).state;

    const { state } = play(born, 60);

    expect(state.enemies[0].position).not.toEqual(born.enemies[0].position);
    expect(carriedOnionCloudsOf(state.enemies)[0].position).toEqual(state.enemies[0].position);
  });

  test("has a radius for each layer an onion can lose and live", () => {
    expect(ONION_CLOUD.radiusByLostLayers).toHaveLength(ONION_LAYERS.count - 1);
  });

  test("scatters Bintje's jets while she touches it", () => {
    const edgeOfReach = center.x + 70 + PLAYER.radius;
    const game = gameWithOnionAt(2 * layerHealth);
    const touching = { ...game, enemies: [{ ...game.enemies[0], position: { x: edgeOfReach - ENEMIES.onion.speed, y: center.y } }] };

    const { state } = play(play(touching, 1).state, 1, { ...IDLE, shootAt: east });

    expect(state.shots[0].velocity.y).not.toBe(0);
  });
});

describe("the cloud an onion leaves on the ground", () => {
  test("is none while it lives, even when it loses a layer", () => {
    const game = gameWithOnionAt(2 * layerHealth);

    const { state } = play(game, 30);

    expect(state.onionClouds).toEqual([]);
  });

  test("appears where it dies, of the size it carried", () => {
    const carrying = play(gameWithOnionAt(2 * layerHealth), 1).state;
    const dying = { ...carrying, enemies: [{ ...carrying.enemies[0], health: 0 }] };

    const { state } = play(dying, 1);

    expect(state.enemies).toEqual([]);
    expect(state.onionClouds).toEqual([expect.objectContaining({ radius: 70, ticksLeft: ONION_CLOUD.ticks })]);
    // Le légume fait encore son dernier pas pendant le tick de sa mort.
    expect(distanceBetween(state.onionClouds[0].position, carrying.enemies[0].position)).toBeLessThan(5);
  });

  test("keeps the radius of 100 it had on an onion that lost two layers", () => {
    const gameWithDyingOnion = onionAboutToDie();

    const { state } = play(gameWithDyingOnion, 1);

    expect(state.onionClouds).toEqual([expect.objectContaining({ radius: 100 })]);
  });

  test("is none for an onion killed whole, which carried none", () => {
    const game = gameWithOnionAt(0);

    const { state } = play(game, 1);

    expect(state.enemies).toEqual([]);
    expect(state.onionClouds).toEqual([]);
  });

  test("is gone after 4 s", () => {
    const born = play(onionAboutToDie(), 1).state;

    const beforeTheEnd = play(born, 4 * TICKS_PER_SECOND - 1).state;
    const atTheEnd = play(beforeTheEnd, 1).state;

    expect(beforeTheEnd.onionClouds).toHaveLength(1);
    expect(atTheEnd.onionClouds).toEqual([]);
  });
});

describe("the sound of a carried cloud", () => {
  test("is asked for at its birth, where the onion stands", () => {
    const game = gameWithOnionAt(2 * layerHealth);

    const birth = play(game, 1);
    const afterBirth = play(birth.state, 30);

    expect(birth.events).toEqual([{ type: "onionCloudGrew", position: birth.state.enemies[0].position }]);
    expect(afterBirth.events).toEqual([]);
  });

  test("is asked for again at its growth", () => {
    const born = play(gameWithOnionAt(2 * layerHealth), 1).state;
    const peeledAgain = { ...born, enemies: [{ ...born.enemies[0], health: layerHealth }] };

    const { events } = play(peeledAgain, 30);

    expect(events.filter((event) => event.type === "onionCloudGrew")).toHaveLength(1);
  });
});

const gameInClouds = (positions: Point[]): GameState => {
  const game = gameWithPlayerAt(center);
  const onionClouds = positions.map((position, index) => ({ id: 100 + index, position, radius: groundCloudRadius, ticksLeft: ONION_CLOUD.ticks }));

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
  const edgeOfReach = center.x + groundCloudRadius + PLAYER.radius;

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

  test("still scatters just after she leaves a cloud", () => {
    const inCloud = play(gameInClouds([center]), 1, { ...IDLE, shootAt: east }).state;
    const ready = { ...inCloud, shots: [], player: { ...inCloud.player, ketchupCooldownTicks: 0 } };
    const outOfCloud = movePlayerTo(ready, { x: center.x, y: 800 });

    const { state } = play(outOfCloud, 1, { ...IDLE, shootAt: { x: 900, y: 800 } });

    expect(state.shots[0].velocity.y).not.toBe(0);
  });
});

test("a cloud changes nothing for Bintje's walk, her burgers, the vegetables or their shots", () => {
  const kernel = { id: 90, kind: "kernel" as const, position: { x: 700, y: 500 }, velocity: { x: -CORN_KERNEL.speed, y: 0 } };
  const withoutCloud = { ...addEnemy(gameInClouds([]), "carrot", { x: 600, y: 500 }), enemyShots: [kernel] };
  const withCloud = { ...withoutCloud, onionClouds: gameInClouds([center]).onionClouds };
  const input = { ...IDLE, move: { x: 1 as const, y: 0 as const }, throwAt: { x: 600, y: 500 } };

  const clear = play(withoutCloud, 60, input);
  const clouded = play(withCloud, 60, input);

  // Seules ses larmes diffèrent.
  expect({ ...clouded.state, onionClouds: [], player: { ...clouded.state.player, tearsTicksLeft: 0 } }).toEqual(clear.state);
  expect(clouded.events).toEqual(clear.events);
});

/** La mascotte hors de tout nuage, après un tick dans un nuage laissé au sol. */
const justOutOfACloud = (): GameState => {
  const inCloud = play(gameInClouds([center]), 1).state;

  return movePlayerTo({ ...inCloud, onionClouds: [] }, center);
};

const playShootingEast = (game: GameState) => play(game, 1, { ...IDLE, shootAt: east }).state;

describe("Bintje's tears after she leaves a cloud", () => {
  const tearsTicks = 1.5 * TICKS_PER_SECOND;

  test("still scatter her jets until 1.5 s have passed", () => {
    const gameAtLastTearfulTick = play(justOutOfACloud(), tearsTicks - 1).state;

    const state = playShootingEast(gameAtLastTearfulTick);

    expect(state.shots[0].velocity.y).not.toBe(0);
  });

  test("are over after 1.5 s", () => {
    const dry = play(justOutOfACloud(), tearsTicks).state;

    const state = playShootingEast(dry);

    expect(state.shots[0].velocity).toEqual({ x: KETCHUP.speed, y: 0 });
    expect(isCrying(state)).toBe(false);
  });

  test("start again when she touches a cloud again", () => {
    const halfDried = play(justOutOfACloud(), tearsTicks / 2).state;
    const touchingAgain = play({ ...halfDried, onionClouds: gameInClouds([center]).onionClouds }, 1).state;

    const stillTearful = play({ ...touchingAgain, onionClouds: [] }, tearsTicks - 1).state;

    expect(isCrying(stillTearful)).toBe(true);
    expect(isCrying(play(stillTearful, 1).state)).toBe(false);
  });

  test("last no longer for several clouds than for one", () => {
    const inThreeClouds = play(gameInClouds([center, center, center]), 1).state;

    const dry = play({ ...inThreeClouds, onionClouds: [] }, tearsTicks).state;

    expect(isCrying(dry)).toBe(false);
  });
});
