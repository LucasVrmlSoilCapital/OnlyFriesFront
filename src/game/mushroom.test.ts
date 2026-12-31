import { CORN_KERNEL, ENEMIES, FIRE_BLAST, FIRE_TRAIL, MAP, MUSHROOM_GUN, PLAYER, SPORE_PATCH, SPRINT, TICKS_PER_SECOND, VITAMINS } from "./config";
import { GameState, Point, TickInput } from "./state";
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

/** La mascotte en `playerAt` et un champignon, à sa distance gardée sauf autre `distance`, qui sème au tick suivant. */
const gameWithReadyMushroom = (playerAt: Point, distance = MUSHROOM_GUN.keptDistance): GameState => {
  const game = gameWithEnemyAtDistance("mushroom", { playerAt, distance });

  return { ...game, enemies: [{ ...game.enemies[0], gunCooldownTicks: 1 }] };
};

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

const WALKING_SOUTH: TickInput = { ...IDLE, move: { x: 0, y: 1 } };

/** La mascotte au centre, avec une plaque neuve à chacun de ces endroits. */
const gameWithPatchesAt = (positions: Point[]): GameState => {
  const game = gameWithPlayerAt(center);
  const ticksLeft = SPORE_PATCH.warningTicks + SPORE_PATCH.bloomTicks;
  const sporePatches = positions.map((position, index) => ({ id: 100 + index, position, ticksLeft }));

  return { ...game, ticksBeforeNextWave: 10_000, sporePatches };
};

describe("the mushroom's spore patches", () => {
  const { cooldownTicks, keptDistance } = MUSHROOM_GUN;
  const patchTicks = SPORE_PATCH.warningTicks + SPORE_PATCH.bloomTicks;

  test("is sown where Bintje will be when it blooms if she keeps walking", () => {
    const { state } = play(gameWithReadyMushroom(center), 1, WALKING_SOUTH);

    const distanceWalkedAtBloom = (1 + SPORE_PATCH.warningTicks) * PLAYER.speed;
    expect(state.sporePatches[0].position).toEqual({ x: center.x, y: center.y + distanceWalkedAtBloom });
  });

  test("is sown further ahead when she sprints", () => {
    const sprintingSouth = { ...WALKING_SOUTH, isSprintKeyHeld: true };

    const { state } = play(gameWithReadyMushroom(center), 1, sprintingSouth);

    const distanceSprintedAtBloom = (1 + SPORE_PATCH.warningTicks) * PLAYER.speed * SPRINT.speedFactor;
    expect(state.sporePatches[0].position.y).toBeCloseTo(center.y + distanceSprintedAtBloom);
  });

  test("is sown on Bintje when she has stopped", () => {
    const game = gameWithReadyMushroom(center);
    const gameBeforeMushroomReady = { ...game, enemies: [{ ...game.enemies[0], gunCooldownTicks: 2 }] };
    const gameAfterWalking = play(gameBeforeMushroomReady, 1, WALKING_SOUTH).state;

    const { state } = play(gameAfterWalking, 1);

    expect(state.sporePatches[0].position).toEqual(gameAfterWalking.player.position);
  });

  test("is sown on Bintje when she pushes against a prop without moving", () => {
    const barrel = MAP.props[0];
    const againstBarrel = { x: barrel.position.x - barrel.radius - PLAYER.radius, y: barrel.position.y };
    const pushingEast = { ...IDLE, move: { x: 1 as const, y: 0 as const } };

    const { state } = play(gameWithReadyMushroom(againstBarrel), 1, pushingEast);

    expect(state.sporePatches[0].position).toEqual(againstBarrel);
  });

  test("stays inside the map when Bintje walks towards its edge", () => {
    const nearBottom = { x: center.x, y: MAP.height - 100 };

    const { state } = play(gameWithReadyMushroom(nearBottom), 1, WALKING_SOUTH);

    expect(state.sporePatches[0].position).toEqual({ x: center.x, y: MAP.height - PLAYER.radius });
  });

  test("hurts Bintje who keeps walking in a straight line", () => {
    const sown = play(gameWithReadyMushroom(center), 1, WALKING_SOUTH).state;

    const { state } = play(sown, SPORE_PATCH.warningTicks + TICKS_PER_SECOND, WALKING_SOUTH);

    expect(state.player.vitamins).toBeGreaterThan(0);
  });

  test("does not hurt Bintje who turns back when it is sown", () => {
    const sown = play(gameWithReadyMushroom(center), 1, WALKING_SOUTH).state;
    const walkingNorth: TickInput = { ...IDLE, move: { x: 0, y: -1 } };

    const { state } = play(sown, SPORE_PATCH.warningTicks + TICKS_PER_SECOND, walkingNorth);

    expect(state.player.vitamins).toBe(0);
  });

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

  test("is sown where Bintje will be, even when the mushroom is off screen", () => {
    const offScreenDistance = 1400;

    const { state } = play(gameWithReadyMushroom(center, offScreenDistance), 1, WALKING_SOUTH);

    const distanceWalkedAtBloom = (1 + SPORE_PATCH.warningTicks) * PLAYER.speed;
    const aheadOfBintje = { x: center.x, y: center.y + distanceWalkedAtBloom };
    expect(state.sporePatches).toEqual([expect.objectContaining({ position: aheadOfBintje, ticksLeft: patchTicks })]);
  });

  test("stays on the ground for 10 s once it has bloomed", () => {
    const awayFromBintje = { x: center.x + 300, y: center.y };
    const warningAndBloomTicks = 11 * TICKS_PER_SECOND;

    const gameBeforePatchIsGone = play(gameWithPatchesAt([awayFromBintje]), warningAndBloomTicks - 1).state;
    const { state } = play(gameBeforePatchIsGone, 1);

    expect(gameBeforePatchIsGone.sporePatches).toHaveLength(1);
    expect(state.sporePatches).toEqual([]);
  });
});

/** La partie jouée jusqu'au tick où les plaques neuves éclosent. */
const justBloomed = (game: GameState): GameState => play(game, SPORE_PATCH.warningTicks - 1).state;

/** Les vitamines prises à chacune de ces secondes, la jauge vidée avant chaque seconde pour ne jamais être pleine. */
const vitaminsGainedEachSecond = (start: GameState, seconds: number): { gains: number[]; state: GameState } => {
  let state = start;
  const gains: number[] = [];

  for (let second = 0; second < seconds; second++) {
    state = play({ ...state, player: { ...state.player, vitamins: 0 } }, TICKS_PER_SECOND).state;
    gains.push(state.player.vitamins);
  }

  return { gains, state };
};

describe("Bintje in a spore patch", () => {
  const { warningTicks, bloomTicks } = SPORE_PATCH;
  // 8 la première seconde, 20 la deuxième.
  const vitaminsOfTwoSeconds = 28;
  const farFromThePatch = { x: center.x + 300, y: center.y };

  test("is not hurt while the patch only warns", () => {
    const { state } = play(gameWithPatchesAt([center]), warningTicks - 1);

    expect(state.player.vitamins).toBe(0);
  });

  test("gains vitamins each second once the patch has bloomed", () => {
    const warned = play(gameWithPatchesAt([center]), warningTicks - 1).state;

    const { state } = play(warned, TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(8);
  });

  test("is hurt more for each second she has spent in the patch", () => {
    const { gains } = vitaminsGainedEachSecond(justBloomed(gameWithPatchesAt([center])), 6);

    expect(gains).toEqual([8, 20, 32, 44, 56, 68]);
  });

  test("is hurt as on entering once she has been out of every patch for 1 s", () => {
    const gameAfterTwoSecondsInside = vitaminsGainedEachSecond(justBloomed(gameWithPatchesAt([center])), 2).state;
    const gameAfterSteppingOut = play(movePlayerTo(gameAfterTwoSecondsInside, farFromThePatch), TICKS_PER_SECOND).state;

    const { gains } = vitaminsGainedEachSecond(movePlayerTo(gameAfterSteppingOut, center), 2);

    expect(gains).toEqual([8, 20]);
  });

  test("is hurt as if she had never left when she steps back in before 1 s", () => {
    const gameAfterTwoSecondsInside = vitaminsGainedEachSecond(justBloomed(gameWithPatchesAt([center])), 2).state;
    const gameAfterSteppingOut = play(movePlayerTo(gameAfterTwoSecondsInside, farFromThePatch), TICKS_PER_SECOND - 1).state;

    const { gains } = vitaminsGainedEachSecond(movePlayerTo(gameAfterSteppingOut, center), 2);

    expect(gains).toEqual([32, 44]);
  });

  test("takes the damage of the patch plus the damage of a trail of fire when she stands in both", () => {
    const game = justBloomed(gameWithPatchesAt([center]));
    const trailFlames = [{ id: 200, position: center, ticksLeft: FIRE_TRAIL.burnTicks }];

    const { state } = play({ ...game, trailFlames }, TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(8 + FIRE_TRAIL.vitaminsPerSecond);
  });

  test("takes the damage of the patch plus the damage of a blast of fire when she stands in both", () => {
    const game = justBloomed(gameWithPatchesAt([center]));
    const fireBlasts = [{ id: 200, position: center, ticksLeft: FIRE_BLAST.burnTicks }];

    const { state } = play({ ...game, fireBlasts }, TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(8 + FIRE_BLAST.vitaminsPerSecond);
  });

  test("is no longer hurt once the patch is gone", () => {
    const game = gameWithPatchesAt([center]);
    const endingGame = { ...game, sporePatches: [{ ...game.sporePatches[0], ticksLeft: 2 * TICKS_PER_SECOND + 1 }] };

    const { state } = play(endingGame, 3 * TICKS_PER_SECOND);

    expect(state.sporePatches).toEqual([]);
    expect(state.player.vitamins).toBe(vitaminsOfTwoSeconds);
  });

  test("is hurt as far as 90 from the middle of a patch, plus her own radius", () => {
    const patchAt = { x: center.x + 90 + PLAYER.radius - 1, y: center.y };

    const { state } = play(gameWithPatchesAt([patchAt]), warningTicks + TICKS_PER_SECOND);

    expect(state.player.vitamins).toBeGreaterThan(0);
  });

  test("is not hurt beside a patch", () => {
    const beside = { x: center.x + SPORE_PATCH.radius + PLAYER.radius + 1, y: center.y };

    const { state } = play(gameWithPatchesAt([beside]), warningTicks + bloomTicks);

    expect(state.player.vitamins).toBe(0);
  });

  test("gains no more vitamins in several patches than in one", () => {
    const { state } = play(justBloomed(gameWithPatchesAt([center, center, center])), 2 * TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(vitaminsOfTwoSeconds);
  });

  test("is hurt while protected after a hit", () => {
    const game = gameWithPatchesAt([center]);
    const protectedGame = { ...game, player: { ...game.player, protectedTicks: warningTicks + bloomTicks } };

    const { state } = play(justBloomed(protectedGame), 2 * TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(vitaminsOfTwoSeconds);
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
  expect(state.player.vitamins).toBe(SPORE_PATCH.vitaminsPerSecondOnEntering);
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

  expect({ ...patched.state, sporePatches: [], player: { ...patched.state.player, vitamins: 0, sporeExposure: null } }).toEqual({
    ...clear.state,
    player: { ...clear.state.player, vitamins: 0 },
  });
  expect(patched.events).toEqual(clear.events);
});
