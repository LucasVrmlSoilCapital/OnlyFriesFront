import { ENEMIES, KETCHUP, PLAYER, SPROUT_LEAF, SPROUT_RING, TICKS_PER_SECOND, WAVES } from "./config";
import { distanceBetween } from "./geometry";
import { GameEvent, GameState, Point } from "./state";
import { addEnemy, gameWithPlayerAt, IDLE, play, playWaveAt } from "./testGames";

const center = { x: 500, y: 500 };

const playWave = (wave: number) => playWaveAt(center, wave);

const sproutOf = (game: GameState) => game.enemies.find((enemy) => enemy.kind === "sprout");

// Le chou seul après sa vague, et une mascotte qui ne craint rien.
const gameWithBoss = (): GameState => {
  const start = gameWithPlayerAt(center);
  const player = { ...start.player, protectedTicks: 100_000 };

  return addEnemy({ ...start, player, waveNumber: 10 }, "sprout", { x: 500, y: 150 });
};

describe("the boss", () => {
  test("a giant Brussels sprout arrives with a few carrots at the tenth wave", () => {
    const { state, events } = playWave(10);

    expect(state.enemies.map((enemy) => enemy.kind)).toEqual(["sprout", "carrot", "carrot", "carrot", "carrot"]);
    expect(events).toContainEqual({ type: "bossArrived", wave: 10 });
  });

  test("no boss arrives in the waves between two boss waves", () => {
    const { state, events } = playWave(6);

    expect(sproutOf(state)).toBeUndefined();
    expect(events.map((event) => event.type)).not.toContain("bossArrived");
  });

  test("the boss comes back tougher at its next visit", () => {
    const first = sproutOf(playWave(10).state);
    const second = sproutOf(playWave(25).state);

    expect(first?.health).toBe(2 * ENEMIES.sprout.health);
    expect(second?.health).toBe(5 * ENEMIES.sprout.health);
    expect(second?.maxHealth).toBe(5 * ENEMIES.sprout.health);
    expect(ENEMIES.sprout.health).toBeGreaterThanOrEqual(5 * ENEMIES.broccoli.health);
  });
});

describe("while the boss lives", () => {
  const carrotsOf = (game: GameState) => game.enemies.filter((enemy) => enemy.kind === "carrot");

  test("the next wave does not come", () => {
    const { state } = play(gameWithBoss(), 60 * TICKS_PER_SECOND);

    expect(state.waveNumber).toBe(10);
  });

  test("no carrot joins those the boss came with", () => {
    const arrived = playWave(10).state;
    const player = { ...arrived.player, protectedTicks: 100_000 };

    const { state } = play({ ...arrived, player }, 60 * TICKS_PER_SECOND);

    expect(carrotsOf(state)).toHaveLength(4);
  });
});

// Le boss cloué au sol : seuls sa marche et ses anneaux jouent.
const addGroundedBoss = (game: GameState, position: Point): GameState => {
  const withBoss = addEnemy(game, "sprout", position);

  return { ...withBoss, enemies: withBoss.enemies.map((enemy) => ({ ...enemy, jump: null })) };
};

describe("the boss's attack", () => {
  const sproutPosition = { x: 500, y: 150 };
  const atFirstVisit = { ...gameWithPlayerAt(center), waveNumber: 10 };
  const leafDirections = (game: GameState) =>
    game.enemyShots.map(({ velocity }) => `${velocity.x.toFixed(2)} ${velocity.y.toFixed(2)}`);

  test("the boss bursts a ring of leaves all around it", () => {
    const game = addGroundedBoss(atFirstVisit, sproutPosition);

    const { state } = play(game, SPROUT_RING.cooldownTicks);

    expect(state.enemyShots).toHaveLength(16);
    expect(state.enemyShots.every((shot) => shot.kind === "leaf")).toBe(true);
    expect(state.enemyShots.filter((shot) => shot.velocity.x > 0).length).toBeGreaterThanOrEqual(7);
    expect(state.enemyShots.filter((shot) => shot.velocity.x < 0).length).toBeGreaterThanOrEqual(7);
    expect(state.enemyShots.filter((shot) => shot.velocity.y > 0).length).toBeGreaterThanOrEqual(7);
    expect(state.enemyShots.filter((shot) => shot.velocity.y < 0).length).toBeGreaterThanOrEqual(7);
  });

  const { volleyGapTicks } = SPROUT_RING;
  // Les ticks, sur les `ticks` joués, où le boss crache un anneau.
  const ringTicks = (start: GameState, ticks: number): number[] => {
    const ticksWithRing: number[] = [];
    let game = start;
    for (let tick = 1; tick <= ticks; tick++) {
      const { state, events } = play(game, 1);
      if (events.some((event) => event.type === "shotFired")) {
        ticksWithRing.push(tick);
      }
      game = state;
    }

    return ticksWithRing;
  };

  test("the boss bursts two rings in quick succession at his first visit", () => {
    const game = addGroundedBoss(atFirstVisit, sproutPosition);

    const ticks = ringTicks(game, SPROUT_RING.cooldownTicks + 3 * volleyGapTicks);

    const first = SPROUT_RING.cooldownTicks;
    expect(ticks).toEqual([first, first + volleyGapTicks]);
  });

  test("the next ring is turned, so that the gaps move", () => {
    const game = addGroundedBoss(atFirstVisit, sproutPosition);

    const first = play(game, SPROUT_RING.cooldownTicks);
    const second = play({ ...first.state, enemyShots: [] }, volleyGapTicks);

    expect(second.state.enemyShots).toHaveLength(16);
    expect(leafDirections(second.state)).not.toEqual(leafDirections(first.state));
  });

  // Les deux anneaux partent d'un boss au nord d'une mascotte que rien ne protège, qui marche `walkTicks` ticks
  // vers l'est puis s'arrête.
  const vitaminsAfterTheRings = (walkTicks: number): number => {
    const game = addGroundedBoss(atFirstVisit, sproutPosition);
    const readyToFire = { ...game, enemies: [{ ...game.enemies[0], gunCooldownTicks: 1 }] };
    const playedTicks = 100;

    const walked = play(readyToFire, walkTicks, { ...IDLE, move: { x: 1, y: 0 } }).state;

    return play(walked, playedTicks - walkTicks).state.player.vitamins;
  };

  test("a mascot that stands in the line of a leaf is hit", () => {
    // Les dégâts d'une feuille augmentent à chaque vague : 33 à la vague 10.
    const leafDamageAtWave10 = 33;

    expect(vitaminsAfterTheRings(0)).toBe(leafDamageAtWave10);
  });

  test("a mascot that steps between two leaves takes neither of the two rings", () => {
    expect(vitaminsAfterTheRings(8)).toBe(0);
  });

  const bossRightAfterItsRings = (health: number) => {
    const game = addGroundedBoss(atFirstVisit, sproutPosition);
    const readyToFire = { ...game, enemies: [{ ...game.enemies[0], health, gunCooldownTicks: 1 }] };

    return { ...play(readyToFire, 1 + volleyGapTicks).state, enemyShots: [] };
  };

  test("the next rings come 2.5 s after the last one at full life", () => {
    const game = bossRightAfterItsRings(ENEMIES.sprout.health);

    const justBefore = play(game, 2.5 * TICKS_PER_SECOND - 1);
    const { events } = play(justBefore.state, 1);

    expect(justBefore.events.map((event) => event.type)).not.toContain("shotFired");
    expect(events.map((event) => event.type)).toContain("shotFired");
  });

  test("the next rings come about 1.2 s after the last one when the boss is nearly beaten", () => {
    const game = bossRightAfterItsRings(1);

    const justBefore = play(game, 1.2 * TICKS_PER_SECOND);
    const { events } = play(justBefore.state, 1);

    expect(justBefore.events.map((event) => event.type)).not.toContain("shotFired");
    expect(events.map((event) => event.type)).toContain("shotFired");
  });

  test("a leaf that hits the mascot fills the vitamin bar", () => {
    const start = gameWithPlayerAt(center);
    const leaf = { id: 99, kind: "leaf" as const, position: center, velocity: { x: 0, y: 0 } };

    const { state } = play({ ...start, enemyShots: [leaf] }, 1);

    expect(state.player.vitamins).toBe(SPROUT_LEAF.damage);
  });

  test("the boss walks up to the mascot and stops against it", () => {
    const game = addGroundedBoss(atFirstVisit, { x: 500, y: 100 });

    const { state } = play(game, 600);

    expect(distanceBetween(center, state.enemies[0].position)).toBeLessThan(ENEMIES.sprout.radius + PLAYER.radius);
  });
});

describe("the boss's guard", () => {
  const peasOf = (game: GameState) => game.enemies.filter((enemy) => enemy.kind === "pea");
  const bossWithLife = (health: number): GameState => {
    const game = addGroundedBoss(gameWithPlayerAt(center), { x: 900, y: 500 });

    return { ...game, enemies: [{ ...game.enemies[0], health }] };
  };

  test("stays away while the boss keeps more than half of its life", () => {
    const { state } = play(bossWithLife(ENEMIES.sprout.health / 2 + 1), 1);

    expect(peasOf(state)).toHaveLength(0);
  });

  test("comes as six peas around the boss at half its life", () => {
    const { state } = play(bossWithLife(ENEMIES.sprout.health / 2), 1);

    const distances = peasOf(state).map((pea) => distanceBetween(pea.position, state.enemies[0].position));
    expect(distances).toHaveLength(6);
    expect(Math.max(...distances)).toBeLessThan(2 * ENEMIES.sprout.radius);
  });

  test("is called only once", () => {
    const gameWithGuardCalled = play(bossWithLife(ENEMIES.sprout.health / 2), 1).state;

    const { state } = play({ ...gameWithGuardCalled, enemies: gameWithGuardCalled.enemies.filter((enemy) => enemy.kind === "sprout") }, 60);

    expect(peasOf(state)).toHaveLength(0);
  });
});

describe("beating the boss", () => {
  const position: Point = { x: 650, y: 500 };

  const beatBoss = (seed: number) => {
    const start = addEnemy(gameWithPlayerAt(center), "sprout", position);
    const weakened = { ...start, randomState: seed, enemies: [{ ...start.enemies[0], health: KETCHUP.damage, hasCalledGuard: true }] };

    return play(weakened, 10, { ...IDLE, shootAt: position });
  };

  test("beating the boss gives a large score", () => {
    const { state, events } = beatBoss(1);

    expect(state.cholesterolScore).toBe(ENEMIES.sprout.points);
    expect(ENEMIES.sprout.points).toBeGreaterThanOrEqual(5 * ENEMIES.broccoli.points);
    expect(events.map((event: GameEvent) => event.type)).toContain("enemyDefeated");
  });

  test("the next wave comes a short pause after the boss and all other enemies are beaten", () => {
    const gameHeldByBoss = play(gameWithBoss(), 60 * TICKS_PER_SECOND).state;

    const { state } = play({ ...gameHeldByBoss, enemies: [], waitingEnemies: [] }, WAVES.pauseTicks);

    expect(state.waveNumber).toBe(11);
  });

  const seeds = Array.from({ length: 100 }, (_, index) => index + 1);

  test("the boss always drops something", () => {
    const drops = seeds.map((seed) => beatBoss(seed).state.drops);

    expect(drops.every((dropped) => dropped.length === 1)).toBe(true);
  });

  test("the boss can drop any of the objects", () => {
    const kinds = seeds.flatMap((seed) => beatBoss(seed).state.drops.map((drop) => drop.kind));

    expect(new Set(kinds)).toEqual(new Set(["burger", "fries", "mayo", "samurai"]));
  });
});
