import { DROPS, ENEMIES, KETCHUP, PLAYER, TICKS_PER_SECOND } from "./config";
import { Drop, EnemyKind, GameState, Point } from "./state";
import { addDrop, addEnemy, gameAwaitingOffer, gameWithPlayerAt, IDLE, play } from "./testGames";

const center = { x: 500, y: 500 };

const shootLastHit = (game: GameState, position: Point) => {
  const [enemy] = game.enemies;
  const weakened = { ...game, enemies: [{ ...enemy, health: KETCHUP.damage }] };
  const fired = play(weakened, 1, { ...IDLE, shootAt: position });
  const after = play(fired.state, 10);

  return { state: after.state, events: [...fired.events, ...after.events] };
};

const dropsOverSeeds = (seedCount: number): Drop[] => {
  const position = { x: 600, y: 500 };
  const start = addEnemy(gameWithPlayerAt(center), "carrot", position);
  const seeds = Array.from({ length: seedCount }, (_, index) => index + 1);

  return seeds.flatMap((seed) => shootLastHit({ ...start, randomState: seed }, position).state.drops);
};

// The game on the tick where this vegetable, already without life, falls and drops fries far from the mascot, with no
// wave coming for a long time.
const gameWithFriesDroppedBy = (kind: EnemyKind): GameState => {
  const start = addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 100_000 }, kind, { x: 800, y: 500 });
  const gameWithDefeatedEnemy = { ...start, enemies: [{ ...start.enemies[0], health: 0 }] };

  for (let seed = 1; seed <= 100; seed++) {
    const { state } = play({ ...gameWithDefeatedEnemy, randomState: seed }, 1);
    if (state.drops.some((drop) => drop.kind === "fries")) {
      return state;
    }
  }

  throw new Error("aucune graine ne fait tomber de frites");
};

describe("beaten enemies", () => {
  test("a beaten enemy leaves the map and raises the cholesterol score by its kind", () => {
    const position = { x: 600, y: 500 };
    const game = addEnemy(gameWithPlayerAt(center), "broccoli", position);

    const { state, events } = shootLastHit(game, position);

    expect(state.enemies).toEqual([]);
    expect(state.cholesterolScore).toBe(ENEMIES.broccoli.points);
    expect(events).toContainEqual(
      expect.objectContaining({ type: "enemyDefeated", kind: "broccoli", points: ENEMIES.broccoli.points }),
    );
  });

  test("the score of each beaten enemy adds to the score so far", () => {
    const position = { x: 600, y: 500 };
    const start = addEnemy(gameWithPlayerAt(center), "carrot", position);
    const game = { ...start, cholesterolScore: 100 };

    const { state } = shootLastHit(game, position);

    expect(state.cholesterolScore).toBe(100 + ENEMIES.carrot.points);
  });

  test("beaten enemies sometimes drop fries and more rarely a burger", () => {
    const drops = dropsOverSeeds(400);

    const fries = drops.filter((drop) => drop.kind === "fries");
    const burgers = drops.filter((drop) => drop.kind === "burger");
    expect(burgers.length).toBeGreaterThan(0);
    expect(fries.length).toBeGreaterThan(burgers.length);
    expect(drops.length).toBeLessThan(200);
  });

  test("beaten enemies sometimes drop each of the sauces", () => {
    const kinds = dropsOverSeeds(400).map((drop) => drop.kind);

    expect(kinds).toContain("mayo");
    expect(kinds).toContain("samurai");
  });
});

describe("drops", () => {
  test("picking up fries lowers the vitamin bar", () => {
    const start = addDrop(gameWithPlayerAt(center), "fries", center);
    const game = { ...start, player: { ...start.player, vitamins: 50 } };

    const { state, events } = play(game, 1);

    expect(state.player.vitamins).toBe(50 - DROPS.friesVitamins);
    expect(state.drops).toEqual([]);
    expect(events).toEqual([{ type: "pickup", kind: "fries", position: center }]);
  });

  test("fries do not lower the vitamin bar below empty", () => {
    const game = addDrop(gameWithPlayerAt(center), "fries", center);

    const { state } = play(game, 1);

    expect(state.player.vitamins).toBe(0);
  });

  test("fries left on the map vanish once their time is up", () => {
    const game = gameWithFriesDroppedBy("carrot");

    const gameBeforeTimeIsUp = play(game, DROPS.lastingTicks.fries - 1).state;
    const gameOnceTimeIsUp = play(gameBeforeTimeIsUp, 1).state;

    expect(gameBeforeTimeIsUp.drops.map((drop) => drop.kind)).toEqual(["fries"]);
    expect(gameOnceTimeIsUp.drops).toEqual([]);
  });

  test("the fries of a beaten boss stay as long as those of any other vegetable", () => {
    const game = gameWithFriesDroppedBy("sprout");

    const [fries] = game.drops;

    expect(fries.ticksLeft).toBe(DROPS.lastingTicks.fries);
  });

  test("a burger, a mayo and a samurai sauce left on the map vanish once their time is up", () => {
    const start = { ...gameWithPlayerAt(center), ticksBeforeNextWave: 100_000 };
    const withBurger = addDrop(start, "burger", { x: 800, y: 500 });
    const withMayo = addDrop(withBurger, "mayo", { x: 800, y: 600 });
    const game = addDrop(withMayo, "samurai", { x: 800, y: 700 });

    const gameBeforeTimeIsUp = play(game, 30 * TICKS_PER_SECOND - 1).state;
    const gameOnceTimeIsUp = play(gameBeforeTimeIsUp, 1).state;

    expect(gameBeforeTimeIsUp.drops.map((drop) => drop.kind)).toEqual(["burger", "mayo", "samurai"]);
    expect(gameOnceTimeIsUp.drops).toEqual([]);
  });

  test("the time of a drop stops while the game waits for the choice of an upgrade", () => {
    const withFries = addDrop(gameWithPlayerAt(center), "fries", { x: 800, y: 500 });
    const game = gameAwaitingOffer(withFries, ["multiShot"]);

    const { state } = play(game, DROPS.lastingTicks.fries + 1);

    expect(state.drops).toEqual(game.drops);
  });

  test("picking up a burger adds a grenade", () => {
    const game = addDrop(gameWithPlayerAt(center), "burger", center);

    const { state } = play(game, 1);

    expect(state.player.burgerCount).toBe(PLAYER.startingBurgers + 1);
    expect(state.drops).toEqual([]);
  });
});
