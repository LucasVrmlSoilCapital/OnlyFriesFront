import { CORN_KERNEL, ENEMIES, MUSHROOM_GUN, PLAYER, SPORE_PATCH, TICKS_PER_SECOND, VITAMINS } from "./config";
import { GameState, Point } from "./state";
import { addEnemy, countInWave, gameWithEnemyAtDistance, gameWithPlayerAt, IDLE, movePlayerTo, play, distanceWalkedTowardsPlayer } from "./testGames";

const center = { x: 500, y: 500 };

describe("the mushroom in the waves", () => {
  test("first comes at the eleventh wave, one of them", () => {
    expect(countInWave(9, "mushroom")).toBe(0);
    expect(countInWave(11, "mushroom")).toBe(1);
  });

  test("comes half a mushroom more at each later wave", () => {
    expect(countInWave(12, "mushroom")).toBe(1);
    expect(countInWave(13, "mushroom")).toBe(2);
    expect(countInWave(14, "mushroom")).toBe(2);
    expect(countInWave(16, "mushroom")).toBe(3);
  });

  test("never replaces the bosses of a wave", () => {
    expect(countInWave(15, "mushroom")).toBe(0);
    expect(countInWave(20, "mushroom")).toBe(0);
  });
});

const gameWithMushroomAt = (distance: number): GameState => gameWithEnemyAtDistance("mushroom", { playerAt: center, distance });

describe("the mushroom's kept distance", () => {
  const { keptDistance, tolerance } = MUSHROOM_GUN;
  const walk = 30 * ENEMIES.mushroom.speed;

  test("walks up to Bintje when it is too far", () => {
    expect(distanceWalkedTowardsPlayer("mushroom", { playerAt: center, distance: keptDistance + tolerance + 100, ticks: 30 })).toBeCloseTo(walk);
  });

  test("backs off when Bintje comes too close", () => {
    expect(distanceWalkedTowardsPlayer("mushroom", { playerAt: center, distance: keptDistance - tolerance - 100, ticks: 30 })).toBeCloseTo(-walk);
  });

  test("stands still at its distance", () => {
    expect(distanceWalkedTowardsPlayer("mushroom", { playerAt: center, distance: keptDistance, ticks: 30 })).toBe(0);
  });
});

describe("the mushroom's spore patches", () => {
  const { cooldownTicks, keptDistance, range } = MUSHROOM_GUN;
  const patchTicks = SPORE_PATCH.warningTicks + SPORE_PATCH.bloomTicks;

  test("is sown where Bintje stands, once the mushroom is ready", () => {
    const readying = play(gameWithMushroomAt(keptDistance), cooldownTicks - 1).state;
    const steppedAside = movePlayerTo(readying, { x: center.x, y: center.y + 30 });

    const { state } = play(steppedAside, 1);

    expect(readying.sporePatches).toEqual([]);
    expect(state.sporePatches).toEqual([expect.objectContaining({ position: { x: center.x, y: center.y + 30 }, ticksLeft: patchTicks })]);
  });

  test("is sown again each time the mushroom is ready", () => {
    const { state } = play(gameWithMushroomAt(keptDistance), 2 * cooldownTicks);

    expect(state.sporePatches).toHaveLength(2);
  });

  test("is not sown when Bintje is out of reach", () => {
    const game = gameWithMushroomAt(keptDistance);
    const ready = { ...game, enemies: [{ ...game.enemies[0], gunCooldownTicks: 1 }] };
    const outOfReach = movePlayerTo(ready, { x: center.x + keptDistance - range - 100, y: center.y });

    const { state } = play(outOfReach, 1);

    expect(state.sporePatches).toEqual([]);
  });
});

/** La mascotte au centre, avec une plaque neuve à chacun de ces endroits. */
const gameWithPatchesAt = (positions: Point[]): GameState => {
  const game = gameWithPlayerAt(center);
  const ticksLeft = SPORE_PATCH.warningTicks + SPORE_PATCH.bloomTicks;
  const sporePatches = positions.map((position, index) => ({ id: 100 + index, position, ticksLeft }));

  return { ...game, ticksBeforeNextWave: 10_000, sporePatches };
};

describe("Bintje in a spore patch", () => {
  const { warningTicks, bloomTicks, vitaminsPerSecond } = SPORE_PATCH;
  const bloomedSeconds = bloomTicks / TICKS_PER_SECOND;

  test("is not hurt while the patch only warns", () => {
    const { state } = play(gameWithPatchesAt([center]), warningTicks - 1);

    expect(state.player.vitamins).toBe(0);
  });

  test("gains vitamins each second once the patch has bloomed", () => {
    const warned = play(gameWithPatchesAt([center]), warningTicks - 1).state;

    const { state } = play(warned, TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(vitaminsPerSecond);
  });

  test("is no longer hurt once the patch is gone", () => {
    const { state } = play(gameWithPatchesAt([center]), warningTicks + bloomTicks + TICKS_PER_SECOND);

    expect(state.sporePatches).toEqual([]);
    expect(state.player.vitamins).toBe(bloomedSeconds * vitaminsPerSecond);
  });

  test("is not hurt beside a patch", () => {
    const beside = { x: center.x + SPORE_PATCH.radius + PLAYER.radius + 1, y: center.y };

    const { state } = play(gameWithPatchesAt([beside]), warningTicks + bloomTicks);

    expect(state.player.vitamins).toBe(0);
  });

  test("gains no more vitamins in several patches than in one", () => {
    const { state } = play(gameWithPatchesAt([center, center, center]), warningTicks + bloomTicks);

    expect(state.player.vitamins).toBe(bloomedSeconds * vitaminsPerSecond);
  });

  test("is hurt while protected after a hit", () => {
    const game = gameWithPatchesAt([center]);
    const protectedGame = { ...game, player: { ...game.player, protectedTicks: warningTicks + bloomTicks } };

    const { state } = play(protectedGame, warningTicks + bloomTicks);

    expect(state.player.vitamins).toBe(bloomedSeconds * vitaminsPerSecond);
  });

  test("gets no protection from the patch", () => {
    const { state, events } = play(gameWithPatchesAt([center]), warningTicks + TICKS_PER_SECOND);

    expect(state.player.protectedTicks).toBe(0);
    expect(events).toEqual([]);
  });

  test("loses the game when the spores fill the last vitamins", () => {
    const game = gameWithPatchesAt([center]);
    const almostFull = { ...game, player: { ...game.player, vitamins: VITAMINS.full - 1 } };

    const { state } = play(almostFull, warningTicks + TICKS_PER_SECOND);

    expect(state.isOver).toBe(true);
    expect(state.player.vitamins).toBe(VITAMINS.full);
  });

  test("never passes full vitamins when a hit fills them on the same tick", () => {
    const gameWithFreshPatch = gameWithPatchesAt([center]);
    const sporePatches = [{ ...gameWithFreshPatch.sporePatches[0], ticksLeft: bloomTicks }];
    const almostFull = { ...gameWithFreshPatch.player, vitamins: VITAMINS.full - 1 };
    // Le tick 8 est un de ceux où les spores donnent leur vitamine.
    const game = addEnemy({ ...gameWithFreshPatch, tick: 7, sporePatches, player: almostFull }, "carrot", center);

    const { state } = play(game, 1);

    expect(state.player.vitamins).toBe(VITAMINS.full);
  });
});

test("a patch lives on when its mushroom dies", () => {
  const sown = play(gameWithMushroomAt(MUSHROOM_GUN.keptDistance), MUSHROOM_GUN.cooldownTicks).state;
  const dying = { ...sown, enemies: [{ ...sown.enemies[0], health: 0 }] };

  const { state } = play(dying, SPORE_PATCH.warningTicks - 1 + TICKS_PER_SECOND);

  expect(state.enemies).toEqual([]);
  expect(state.player.vitamins).toBe(SPORE_PATCH.vitaminsPerSecond);
});

test("a patch changes nothing for the vegetables, their shots, Bintje's shots or her burgers", () => {
  const kernel = { id: 90, kind: "kernel" as const, position: { x: 900, y: 500 }, velocity: { x: -CORN_KERNEL.speed, y: 0 } };
  const gameWithBroccoli = addEnemy(gameWithPatchesAt([]), "broccoli", { x: 700, y: 500 });
  // Assez de vie pour rester là jusqu'à la fin du test.
  const withoutPatch = { ...gameWithBroccoli, enemies: [{ ...gameWithBroccoli.enemies[0], health: 1000 }], enemyShots: [kernel] };
  const withPatch = { ...withoutPatch, sporePatches: gameWithPatchesAt([center, { x: 700, y: 500 }]).sporePatches };
  const input = { ...IDLE, shootAt: { x: 700, y: 500 }, throwAt: { x: 700, y: 500 } };
  const ticks = SPORE_PATCH.warningTicks + TICKS_PER_SECOND;

  const clear = play(withoutPatch, ticks, input);
  const patched = play(withPatch, ticks, input);

  expect({ ...patched.state, sporePatches: [], player: { ...patched.state.player, vitamins: 0 } }).toEqual({
    ...clear.state,
    player: { ...clear.state.player, vitamins: 0 },
  });
  expect(patched.events).toEqual(clear.events);
});
