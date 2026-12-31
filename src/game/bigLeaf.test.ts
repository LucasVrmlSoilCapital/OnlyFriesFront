import { BIG_LEAF, ENDIVE_FAN, ENDIVE_HEART_FAN } from "./config";
import { distanceBetween } from "./geometry";
import { GameState, Point } from "./state";
import { addEnemy, gameWithPlayerAt, IDLE, movePlayerTo, play } from "./testGames";

const center = { x: 500, y: 850 };
// À portée de ses feuilles, hors de portée de sa charge.
const east = { x: 1000, y: 850 };

// Le Baron sur le point de lancer sa deuxième salve, face à une mascotte qui ne craint rien.
const baronAboutToThrow = (position: Point = east): GameState => {
  const start = gameWithPlayerAt(center);
  const player = { ...start.player, protectedTicks: 100_000 };
  const game = addEnemy({ ...start, player, waveNumber: 1 }, "endive", position);

  return { ...game, enemies: [{ ...game.enemies[0], salvosFired: 1, gunCooldownTicks: 1 }] };
};

// La feuille vient de partir ; le Baron ne tire plus et ne charge plus.
const leafJustThrown = (game: GameState = baronAboutToThrow()): GameState => {
  const { state } = play(game, 1);
  const [baron] = state.enemies;
  const dash = { phase: "resting" as const, ticksLeft: 100_000, direction: { x: 1, y: 0 } };

  return { ...state, enemies: [{ ...baron, gunCooldownTicks: 100_000, dash }] };
};

const { legTicks } = BIG_LEAF;

// Au tick de son départ, la feuille a déjà volé un tick.
const ticksToTurn = legTicks - 1;
const ticksToReturn = 2 * legTicks - 1;

describe("the big leaf of the Baron Chicon", () => {
  test("is thrown toward the mascot in place of his second fan", () => {
    const { state } = play(baronAboutToThrow(), 1);

    expect(state.bigLeaves).toHaveLength(1);
    expect(state.bigLeaves[0]).toMatchObject({ throwerId: state.enemies[0].id, thrownFrom: state.enemies[0].position });
    expect(state.bigLeaves[0].turnPoint.x).toBeLessThan(center.x);
    expect(state.enemyShots).toEqual([]);
  });

  test("is thrown at a mascot 740 away, within its reach of 750", () => {
    const withinTheReach = { x: center.x + 740, y: center.y };

    const { state } = play(baronAboutToThrow(withinTheReach), 1);

    expect(state.bigLeaves).toHaveLength(1);
  });

  test("gives way to fans when the mascot is 760 away, beyond its reach", () => {
    const beyondTheReach = { x: center.x + 760, y: center.y };

    const { state } = play(baronAboutToThrow(beyondTheReach), 1);

    expect(state.bigLeaves).toEqual([]);
    expect(state.enemyShots).toHaveLength(ENDIVE_FAN.count);
  });

  test("gives way to fans beyond its reach, too, once the Baron has shed his leaves", () => {
    const farBeyondTheReach = { x: center.x + 1200, y: center.y };
    const game = baronAboutToThrow(farBeyondTheReach);
    const baronWithoutLeaves = { ...game.enemies[0], kind: "endiveHeart" as const };

    const { state } = play({ ...game, enemies: [baronWithoutLeaves] }, 1);

    expect(state.bigLeaves).toEqual([]);
    expect(state.enemyShots).toHaveLength(ENDIVE_HEART_FAN.count);
  });

  test("turns back on reaching a mascot who stands still, though it could fly further", () => {
    const { state } = play(leafJustThrown(), ticksToTurn);

    const [leaf] = state.bigLeaves;
    expect(leaf.position).toEqual(leaf.turnPoint);
    expect(distanceBetween(leaf.position, center)).toBeCloseTo(0);
  });

  test("flies out up to 750 from the Baron, after a mascot who is farther", () => {
    const farWest = { x: 100, y: 850 };

    const { state } = play(movePlayerTo(leafJustThrown(), farWest), ticksToTurn);

    const [leaf] = state.bigLeaves;
    expect(distanceBetween(leaf.thrownFrom, leaf.position)).toBeCloseTo(750);
  });

  test("moves its turning point toward where the mascot is now, by 3 a tick", () => {
    const thrown = leafJustThrown();
    const north = { x: 500, y: 400 };

    const { state } = play(movePlayerTo(thrown, north), 1);

    const turnPointBefore = thrown.bigLeaves[0].turnPoint;
    const turnPointAfter = state.bigLeaves[0].turnPoint;
    expect(distanceBetween(turnPointBefore, turnPointAfter)).toBeCloseTo(3);
    expect(distanceBetween(turnPointAfter, north)).toBeCloseTo(distanceBetween(turnPointBefore, north) - 3);
  });

  test("keeps its turning point once it has turned back", () => {
    const turned = play(leafJustThrown(), ticksToTurn).state;

    const { state } = play(movePlayerTo(turned, { x: 500, y: 400 }), legTicks / 2);

    expect(state.bigLeaves[0].turnPoint).toEqual(turned.bigLeaves[0].turnPoint);
  });

  test("comes back along a curve, away from the line it left by", () => {
    const { state } = play(leafJustThrown(), ticksToTurn + legTicks / 2);

    const [leaf] = state.bigLeaves;
    expect(Math.abs(leaf.position.y - center.y)).toBeGreaterThan(100);
  });

  test("returns to the Baron where he stands now, then leaves the game", () => {
    const start = leafJustThrown();
    const movedBaron = { ...start.enemies[0], position: { x: 900, y: 1100 } };

    const landed = play({ ...start, enemies: [movedBaron] }, ticksToReturn).state;
    const after = play(landed, 1).state;

    expect(landed.bigLeaves[0].position).toEqual(landed.enemies[0].position);
    expect(after.bigLeaves).toEqual([]);
  });

  test("flies over the props", () => {
    // Un tonneau est en (300, 300), sur son aller.
    const start = gameWithPlayerAt({ x: 400, y: 300 });
    const game = addEnemy({ ...start, player: { ...start.player, protectedTicks: 100_000 }, waveNumber: 1 }, "endive", {
      x: 900,
      y: 300,
    });
    const thrown = leafJustThrown({ ...game, enemies: [{ ...game.enemies[0], salvosFired: 1, gunCooldownTicks: 1 }] });

    // La mascotte passe derrière le tonneau : la feuille la suit en volant au-dessus du tonneau.
    const { state } = play(movePlayerTo(thrown, { x: 150, y: 300 }), ticksToTurn);

    const [leaf] = state.bigLeaves;
    expect(leaf.position.x).toBeLessThan(200);
  });

  // La mascotte, que rien ne protège, se tient là pendant que la feuille vole.
  const unprotectedAt = (game: GameState, position: Point): GameState => ({
    ...game,
    player: { ...game.player, position, protectedTicks: 0 },
  });

  test("hurts the mascot on its way out, and flies on", () => {
    const game = unprotectedAt(leafJustThrown(), center);

    const { state } = play(game, ticksToTurn);

    expect(state.player.vitamins).toBe(BIG_LEAF.damage);
    expect(state.bigLeaves).toHaveLength(1);
  });

  test("misses a mascot who walks out of its way, though it bends after her", () => {
    const game = unprotectedAt(leafJustThrown(), center);

    const { state } = play(game, ticksToTurn, { ...IDLE, move: { x: 0, y: 1 } });

    expect(state.player.vitamins).toBe(0);
  });

  test("hurts a mascot that stepped aside, on its way back", () => {
    const turned = play(leafJustThrown(), ticksToTurn).state;
    const [onTheWayBack] = play(turned, legTicks / 2).state.bigLeaves;
    const game = unprotectedAt(turned, onTheWayBack.position);

    const { state } = play(game, legTicks / 2);

    expect(state.player.vitamins).toBe(BIG_LEAF.damage);
  });

  test("vanishes with the Baron", () => {
    const thrown = leafJustThrown();

    const { state } = play({ ...thrown, enemies: [{ ...thrown.enemies[0], health: 0 }] }, 2);

    expect(state.bigLeaves).toEqual([]);
  });

  // Les sortes de salves du légume sur ses six premières : la grande feuille ou l'éventail.
  const firstSalvoKinds = (kind: "endive" | "endiveHeart"): string[] =>
    [0, 1, 2, 3, 4, 5].map((salvosFired) => {
      const game = baronAboutToThrow();
      const baron = { ...game.enemies[0], kind, salvosFired };

      const { state } = play({ ...game, enemies: [baron] }, 1);

      return state.bigLeaves.length === 1 ? "big leaf" : "fan";
    });

  test("comes at one salvo in three", () => {
    expect(firstSalvoKinds("endive")).toEqual(["fan", "big leaf", "fan", "fan", "big leaf", "fan"]);
  });

  test("comes at one salvo in two once the Baron has shed its leaves", () => {
    expect(firstSalvoKinds("endiveHeart")).toEqual(["fan", "big leaf", "fan", "big leaf", "fan", "big leaf"]);
  });
});
