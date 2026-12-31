import { CHILI_DASH, FIRE_TRAIL, PLAYER, TICKS_PER_SECOND } from "./config";
import { GameState, Point } from "./state";
import { addEnemy, gameWithPlayerAt, movePlayerTo, play } from "./testGames";

const center = { x: 500, y: 500 };
const inRange = { x: 500 + CHILI_DASH.range - 20, y: 500 };
const { windupTicks, dashTicks, dashSpeed } = CHILI_DASH;
const twoSeconds = 2 * TICKS_PER_SECOND;

/** Un piment à l'est de la mascotte, qui prend son élan au tick suivant, sans vague à venir avant longtemps. */
const chiliFacingMascot = (): GameState =>
  addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "chili", inRange);

/** La partie à la fin de la charge d'un piment qui a manqué la mascotte, écartée au sud. */
const gameAfterMissedDash = (): GameState => {
  const windingUp = play(chiliFacingMascot(), windupTicks).state;
  const steppedAside = movePlayerTo(windingUp, { x: center.x, y: 900 });

  return play(steppedAside, dashTicks).state;
};

describe("the chili's trail of fire", () => {
  test("is laid along the whole way the chili dashed", () => {
    const state = gameAfterMissedDash();

    const flameXs = state.trailFlames.map((flame) => flame.position.x);
    const gapsBetweenFlames = flameXs.slice(1).map((x, index) => flameXs[index] - x);
    expect(flameXs[0]).toBeCloseTo(inRange.x - dashSpeed);
    expect(flameXs[flameXs.length - 1]).toBeCloseTo(inRange.x - dashTicks * dashSpeed);
    expect(Math.max(...gapsBetweenFlames)).toBeLessThanOrEqual(2 * FIRE_TRAIL.radius);
    expect(state.trailFlames.map((flame) => flame.position.y)).toEqual(flameXs.map(() => center.y));
  });

  test("keeps each flame 2 s", () => {
    const dashed = gameAfterMissedDash();
    const [first, second] = dashed.trailFlames;
    // Le premier feu a été posé au premier tick de la charge.
    const firstStillBurning = play(dashed, twoSeconds - dashTicks).state;

    const { state } = play(firstStillBurning, 1);

    expect(firstStillBurning.trailFlames[0].id).toBe(first.id);
    expect(state.trailFlames[0].id).toBe(second.id);
  });

  test("is gone 2 s after the end of the dash", () => {
    const { state } = play(gameAfterMissedDash(), twoSeconds);

    expect(state.trailFlames).toEqual([]);
  });
});

/** La mascotte au centre, sur un feu neuf à chacun de ces endroits. */
const gameWithFlamesAt = (positions: Point[]): GameState => {
  const trailFlames = positions.map((position, index) => ({ id: 100 + index, position, ticksLeft: twoSeconds }));

  return { ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000, trailFlames };
};

describe("Bintje in a trail of fire", () => {
  test("gains 10 vitamins each second", () => {
    const { state } = play(gameWithFlamesAt([center]), TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(10);
  });

  test("is not hurt beside a flame", () => {
    const beside = { x: center.x + FIRE_TRAIL.radius + PLAYER.radius + 1, y: center.y };

    const { state } = play(gameWithFlamesAt([beside]), TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(0);
  });

  test("gains no more vitamins on several flames than on one", () => {
    const { state } = play(gameWithFlamesAt([center, center, center]), TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(10);
  });

  test("is hurt while protected after a hit", () => {
    const game = gameWithFlamesAt([center]);
    const protectedGame = { ...game, player: { ...game.player, protectedTicks: PLAYER.protectionTicks } };

    const { state } = play(protectedGame, TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(10);
  });

  test("gets no protection from the fire", () => {
    const { state } = play(gameWithFlamesAt([center]), TICKS_PER_SECOND);

    expect(state.player.protectedTicks).toBe(0);
  });
});
