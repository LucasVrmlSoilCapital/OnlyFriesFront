import { DROPS, ENEMIES, KETCHUP, PLAYER } from "./config";
import { Drop, GameState, Point } from "./state";
import { addDrop, addEnemy, gameWithPlayerAt, IDLE, play } from "./testGames";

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

  test("picking up a burger adds a grenade", () => {
    const game = addDrop(gameWithPlayerAt(center), "burger", center);

    const { state } = play(game, 1);

    expect(state.player.burgerCount).toBe(PLAYER.startingBurgers + 1);
    expect(state.drops).toEqual([]);
  });
});
