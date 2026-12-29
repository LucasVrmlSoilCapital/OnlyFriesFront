import { ENEMIES, KETCHUP, PLAYER, SPROUT_LEAF, SPROUT_RING, WAVES } from "./config";
import { distanceBetween } from "./geometry";
import { GameEvent, GameState, Point } from "./state";
import { addEnemy, gameWithPlayerAt, IDLE, play, podsOneTooManyForTheMap } from "./testGames";

const center = { x: 500, y: 500 };

const playWave = (wave: number) => {
  const game = { ...gameWithPlayerAt(center), waveNumber: wave - 1 };

  return play(game, WAVES.pauseTicks);
};

const sproutOf = (game: GameState) => game.enemies.find((enemy) => enemy.kind === "sprout");

// Le chou seul après sa vague, et une mascotte qui ne craint rien.
const gameWithBoss = (): GameState => {
  const start = gameWithPlayerAt(center);
  const player = { ...start.player, protectedTicks: 100_000 };

  return addEnemy({ ...start, player, waveNumber: 5 }, "sprout", { x: 500, y: 150 });
};

describe("the boss", () => {
  test("a giant Brussels sprout arrives with a few carrots at the fifth wave", () => {
    const { state, events } = playWave(5);

    expect(state.enemies.map((enemy) => enemy.kind)).toEqual(["sprout", "carrot", "carrot", "carrot", "carrot"]);
    expect(events).toContainEqual({ type: "bossArrived", wave: 5 });
  });

  test("no boss arrives in the waves between two boss waves", () => {
    const { state, events } = playWave(6);

    expect(sproutOf(state)).toBeUndefined();
    expect(events.map((event) => event.type)).not.toContain("bossArrived");
  });

  test("the boss comes back tougher every fifth wave", () => {
    const first = sproutOf(playWave(5).state);
    const second = sproutOf(playWave(10).state);

    expect(first?.health).toBe(ENEMIES.sprout.health);
    expect(second?.health).toBe(2 * ENEMIES.sprout.health);
    expect(second?.maxHealth).toBe(2 * ENEMIES.sprout.health);
    expect(ENEMIES.sprout.health).toBeGreaterThanOrEqual(5 * ENEMIES.broccoli.health);
  });
});

describe("while the boss lives", () => {
  const carrotsOf = (game: GameState) => game.enemies.filter((enemy) => enemy.kind === "carrot");

  test("the next wave does not come", () => {
    const { state } = play(gameWithBoss(), 3 * WAVES.intervalTicks);

    expect(state.waveNumber).toBe(5);
  });

  test("carrots keep arriving, a few at a time", () => {
    const { escortEveryTicks } = WAVES.boss;

    const beforeFirstEscort = play(gameWithBoss(), escortEveryTicks - 1).state;
    const afterFirstEscort = play(beforeFirstEscort, 1).state;
    const afterSecondEscort = play(afterFirstEscort, escortEveryTicks).state;

    expect(carrotsOf(beforeFirstEscort)).toHaveLength(0);
    expect(carrotsOf(afterFirstEscort)).toHaveLength(4);
    expect(carrotsOf(afterSecondEscort)).toHaveLength(8);
  });

  test("no carrot joins the queue while other enemies wait for a place", () => {
    const game = { ...gameWithBoss(), waitingEnemies: podsOneTooManyForTheMap() };

    const { state } = play(game, 3 * WAVES.boss.escortEveryTicks);

    // La carte est pleine : le boss et treize cosses.
    expect(state.waitingEnemies).toEqual([{ kind: "peapod", health: 4 }]);
  });
});

describe("the boss's attack", () => {
  const sproutPosition = { x: 500, y: 150 };
  const leafDirections = (game: GameState) =>
    game.enemyShots.map(({ velocity }) => `${velocity.x.toFixed(2)} ${velocity.y.toFixed(2)}`);

  test("the boss bursts a ring of leaves all around it", () => {
    const game = addEnemy(gameWithPlayerAt(center), "sprout", sproutPosition);

    const { state } = play(game, SPROUT_RING.cooldownTicks);

    expect(state.enemyShots).toHaveLength(8);
    expect(state.enemyShots.every((shot) => shot.kind === "leaf")).toBe(true);
    expect(state.enemyShots.filter((shot) => shot.velocity.x > 0).length).toBeGreaterThanOrEqual(3);
    expect(state.enemyShots.filter((shot) => shot.velocity.x < 0).length).toBeGreaterThanOrEqual(3);
    expect(state.enemyShots.filter((shot) => shot.velocity.y > 0).length).toBeGreaterThanOrEqual(3);
    expect(state.enemyShots.filter((shot) => shot.velocity.y < 0).length).toBeGreaterThanOrEqual(3);
  });

  test("the next ring is turned, so that the gaps move", () => {
    const game = addEnemy(gameWithPlayerAt(center), "sprout", sproutPosition);

    const first = play(game, SPROUT_RING.cooldownTicks);
    const second = play({ ...first.state, enemyShots: [] }, SPROUT_RING.cooldownTicks);

    expect(second.state.enemyShots).toHaveLength(8);
    expect(leafDirections(second.state)).not.toEqual(leafDirections(first.state));
  });

  test("a leaf that hits the mascot fills the vitamin bar", () => {
    const start = gameWithPlayerAt(center);
    const leaf = { id: 99, kind: "leaf" as const, position: center, velocity: { x: 0, y: 0 } };

    const { state } = play({ ...start, enemyShots: [leaf] }, 1);

    expect(state.player.vitamins).toBe(SPROUT_LEAF.damage);
  });

  test("the boss walks up to the mascot and stops against it", () => {
    const game = addEnemy(gameWithPlayerAt(center), "sprout", { x: 500, y: 100 });

    const { state } = play(game, 600);

    expect(distanceBetween(center, state.enemies[0].position)).toBeLessThan(ENEMIES.sprout.radius + PLAYER.radius);
  });
});

describe("beating the boss", () => {
  const position: Point = { x: 650, y: 500 };

  const beatBoss = (seed: number) => {
    const start = addEnemy(gameWithPlayerAt(center), "sprout", position);
    const weakened = { ...start, randomState: seed, enemies: [{ ...start.enemies[0], health: KETCHUP.damage }] };

    return play(weakened, 10, { ...IDLE, shootAt: position });
  };

  test("beating the boss gives a large score", () => {
    const { state, events } = beatBoss(1);

    expect(state.cholesterolScore).toBe(ENEMIES.sprout.points);
    expect(ENEMIES.sprout.points).toBeGreaterThanOrEqual(5 * ENEMIES.broccoli.points);
    expect(events.map((event: GameEvent) => event.type)).toContain("enemyDefeated");
  });

  test("the next wave comes a short pause after the boss and all other enemies are beaten", () => {
    const gameHeldByBoss = play(gameWithBoss(), 3 * WAVES.intervalTicks).state;

    const { state } = play({ ...gameHeldByBoss, enemies: [], waitingEnemies: [] }, WAVES.pauseTicks);

    expect(state.waveNumber).toBe(6);
  });

  test("the time before the next wave counts from the last carrots that joined the boss", () => {
    const withEscort = play(gameWithBoss(), WAVES.boss.escortEveryTicks).state;
    const carrotsLeft = { ...withEscort, enemies: withEscort.enemies.filter((enemy) => enemy.kind === "carrot") };

    const justBeforeNextWave = play(carrotsLeft, WAVES.intervalTicks - 1);
    const { state } = play(justBeforeNextWave.state, 1);

    expect(justBeforeNextWave.state.waveNumber).toBe(5);
    expect(state.waveNumber).toBe(6);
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
