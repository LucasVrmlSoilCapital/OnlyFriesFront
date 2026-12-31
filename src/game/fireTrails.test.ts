import { CHILI_DASH, CORN_KERNEL, ENDIVE_CHARGE, FIRE_TRAIL, PLAYER, TICKS_PER_SECOND } from "./config";
import { GameState, Point, StepResult } from "./state";
import { addEnemy, gameWithPlayerAt, IDLE, movePlayerTo, play } from "./testGames";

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

  test("is announced once, when the dash starts", () => {
    const windingUp = play(chiliFacingMascot(), windupTicks).state;

    const { events } = play(windingUp, dashTicks);

    expect(events.filter((event) => event.type === "fireTrailLit")).toEqual([
      { type: "fireTrailLit", position: { x: inRange.x - dashSpeed, y: center.y } },
    ]);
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

  test("is not left by the Baron's charge", () => {
    const facingBaron = addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "endive", inRange);

    const { state } = play(facingBaron, ENDIVE_CHARGE.windupTicks + ENDIVE_CHARGE.dashTicks);

    expect(state.enemies[0].dash?.phase).toBe("dashing");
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

test("a trail changes nothing for the vegetables, their shots, Bintje's shots or her burgers", () => {
  const kernel = { id: 90, kind: "kernel" as const, position: { x: 900, y: 500 }, velocity: { x: -CORN_KERNEL.speed, y: 0 } };
  const gameWithChili = addEnemy(gameWithFlamesAt([]), "chili", { x: 900, y: 500 });
  // Assez de vie pour rester là jusqu'à la fin du test.
  const withoutFlame = { ...gameWithChili, enemies: [{ ...gameWithChili.enemies[0], health: 1000 }], enemyShots: [kernel] };
  const withFlames = { ...withoutFlame, trailFlames: gameWithFlamesAt([center, { x: 700, y: 500 }, { x: 900, y: 500 }]).trailFlames };
  const input = { ...IDLE, shootAt: { x: 700, y: 500 }, throwAt: { x: 700, y: 500 } };

  const playedWithoutFlame = play(withoutFlame, TICKS_PER_SECOND, input);
  const playedWithFlames = play(withFlames, TICKS_PER_SECOND, input);

  // Les deux parties se comparent sans ce que la traînée change : les feux et les vitamines de la mascotte.
  const stateWithoutFlamesAndVitamins = ({ state }: StepResult) => ({ ...state, trailFlames: [], player: { ...state.player, vitamins: 0 } });
  expect(stateWithoutFlamesAndVitamins(playedWithFlames)).toEqual(stateWithoutFlamesAndVitamins(playedWithoutFlame));
  expect(playedWithFlames.events).toEqual(playedWithoutFlame.events);
});
