import { CHILI_DASH, ENDIVE_CHARGE, KETCHUP, MAP, PLAYER } from "./config";
import { distanceBetween } from "./geometry";
import { GameState, Point } from "./state";
import { gameWithEnemyAtDistance, gameWithPlayerAt, movePlayerTo, play } from "./testGames";

const center = { x: 500, y: 500 };
const dashEnd = { x: center.x + CHILI_DASH.range - 20 - CHILI_DASH.dashTicks * CHILI_DASH.dashSpeed, y: center.y };

/** Un piment à un tick de la fin de sa charge vers l'ouest, qui a manqué la mascotte, écartée au sud. */
const gameBeforeDashEnd = (): GameState => {
  const facingChili = gameWithEnemyAtDistance("chili", { playerAt: center, distance: CHILI_DASH.range - 20 });
  const windingUp = play(facingChili, CHILI_DASH.windupTicks).state;
  const steppedAside = movePlayerTo(windingUp, { x: center.x, y: 900 });

  return play(steppedAside, CHILI_DASH.dashTicks - 1).state;
};

// Le cap de `from` vers `to`, en degrés de 0 à 360.
const bearingOf = (from: Point, to: Point): number => ((Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI + 360) % 360;

describe("the fire balls at the end of the chili's dash", () => {
  test("are five, thrown from where the chili stands, 72 degrees apart", () => {
    const dashing = gameBeforeDashEnd();

    const { state } = play(dashing, 1);

    expect(dashing.enemyShots).toEqual([]);
    expect(state.enemyShots.map((shot) => shot.kind)).toEqual(["fireBall", "fireBall", "fireBall", "fireBall", "fireBall"]);
    expect(state.enemyShots.map((shot) => shot.thrownFrom)).toEqual(new Array(5).fill(dashEnd));
    const bearings = state.enemyShots.map((shot) => bearingOf(dashEnd, shot.position)).sort((one, other) => one - other);
    bearings.forEach((bearing, index) => expect(bearing).toBeCloseTo(72 * index, 3));
  });

  test("are announced once, where the chili throws them", () => {
    const dashing = gameBeforeDashEnd();

    const { events } = play(dashing, CHILI_DASH.restTicks);

    expect(events.filter((event) => event.type === "fireBallsThrown")).toEqual([{ type: "fireBallsThrown", position: dashEnd }]);
  });

  test("fly with no range", () => {
    const thrown = play(gameBeforeDashEnd(), 1).state;

    const { state } = play(thrown, 150);

    const farthest = Math.max(...state.enemyShots.map((shot) => distanceBetween(dashEnd, shot.position)));
    expect(farthest).toBeGreaterThan(600);
  });
});

test("a chili beaten during its dash throws no fire ball", () => {
  const facingChili = gameWithEnemyAtDistance("chili", { playerAt: center, distance: CHILI_DASH.range - 20 });
  const dashing = play(facingChili, CHILI_DASH.windupTicks + 1).state;
  const [chili] = dashing.enemies;
  // Une giclée posée devant lui : il charge dessus.
  const shotOnItsWay = { id: 90, position: { x: chili.position.x - CHILI_DASH.dashSpeed, y: chili.position.y }, velocity: { x: 0, y: 0 } };
  const aboutToBeBeaten = { ...dashing, enemies: [{ ...chili, health: KETCHUP.damage }], shots: [shotOnItsWay] };

  const { state } = play(aboutToBeBeaten, CHILI_DASH.dashTicks);

  expect(state.enemies).toEqual([]);
  expect(state.enemyShots).toEqual([]);
});

test("the Baron's charge throws no fire ball", () => {
  const facingBaron = gameWithEnemyAtDistance("endive", { playerAt: center, distance: CHILI_DASH.range - 20 });

  const { events } = play(facingBaron, ENDIVE_CHARGE.windupTicks + ENDIVE_CHARGE.dashTicks);

  expect(events.filter((event) => event.type === "fireBallsThrown")).toEqual([]);
});

// Une boule de feu seule en `position`, qui file vers l'ouest, la mascotte au centre.
const gameWithFireBallAt = (position: Point): GameState => {
  const fireBall = { id: 90, kind: "fireBall" as const, position, velocity: { x: -5, y: 0 } };

  return { ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000, enemyShots: [fireBall] };
};

describe("a fire ball in flight", () => {
  test("flies until it leaves the map", () => {
    // Sur cette ligne du haut de la carte, aucun décor.
    const almostOut = play(gameWithFireBallAt({ x: 1900, y: 100 }), 380).state;

    const { state } = play(almostOut, 1);

    expect(almostOut.enemyShots.map((shot) => shot.position)).toEqual([{ x: 0, y: 100 }]);
    expect(state.enemyShots).toEqual([]);
  });

  test("is stopped by a prop", () => {
    const barrel = MAP.props[0];
    const touchingTheBarrel = { x: barrel.position.x + barrel.radius + 10 + 5, y: barrel.position.y };

    const { state } = play(gameWithFireBallAt(touchingTheBarrel), 1);

    expect(state.enemyShots).toEqual([]);
  });

  test("hurts the mascot once, for 10 vitamins, and is gone", () => {
    const { state } = play(gameWithFireBallAt({ x: center.x + 40, y: center.y }), PLAYER.protectionTicks + 20);

    expect(state.player.vitamins).toBe(10);
    expect(state.enemyShots).toEqual([]);
  });

  test("has a radius of 10", () => {
    const inReach = gameWithFireBallAt({ x: center.x + PLAYER.radius + 10 + 5, y: center.y });
    const outOfReach = gameWithFireBallAt({ x: center.x + PLAYER.radius + 11 + 5, y: center.y });

    const hit = play(inReach, 1).state;
    const miss = play(outOfReach, 1).state;

    expect(hit.player.vitamins).toBe(10);
    expect(miss.player.vitamins).toBe(0);
  });
});
