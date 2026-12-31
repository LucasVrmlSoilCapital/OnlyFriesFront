import { TICKS_PER_SECOND } from "./config";
import { distanceBetween } from "./geometry";
import { Point } from "./state";
import { addEnemy, gameAtWave3, IDLE, movePlayerTo, play } from "./testGames";

const bintjeAt = { x: 900, y: 900 };
const walkingSouth = { ...IDLE, move: { x: 0 as const, y: 1 as const } };
// Une carotte à 480 à l'est de la mascotte après son premier pas vers le sud, à sa hauteur.
const eastOfHer = { x: 1380, y: 904 };
// Un coureur sur deux coupe la route : ceux dont le numéro est pair.
const CUTTER_ID = 2;
// Un numéro pair dont le côté est l'est.
const EAST_EVEN_ID = 16;

const gameWithCutter = (playerAt: Point, carrotAt: Point) => addEnemy({ ...gameAtWave3(playerAt), nextId: CUTTER_ID }, "carrot", carrotAt);

describe("the runners that cut the mascot's path", () => {
  test("a runner walks at the place where Bintje will be 1.5 s later if she keeps walking", () => {
    const game = gameWithCutter(bintjeAt, eastOfHer);

    const { state } = play(game, 1, walkingSouth);

    // Elle sera en (900, 1264) : la carotte y va d'un pas de 3.
    expect(distanceBetween(state.enemies[0].position, { x: 1377.6, y: 905.8 })).toBeCloseTo(0);
  });

  test("a runner that has walked for 1.5 s still cuts her path", () => {
    const gameAfterWalk = play(gameWithCutter(bintjeAt, eastOfHer), 1.5 * TICKS_PER_SECOND, walkingSouth).state;
    const [runner] = gameAfterWalk.enemies;
    const gameBackAtStart = movePlayerTo({ ...gameAfterWalk, enemies: [{ ...runner, position: eastOfHer }] }, bintjeAt);

    const { state } = play(gameBackAtStart, 1, walkingSouth);

    expect(distanceBetween(state.enemies[0].position, { x: 1377.6, y: 905.8 })).toBeCloseTo(0);
  });

  test("the other runner in two walks straight at her", () => {
    const game = addEnemy(gameAtWave3(bintjeAt), "carrot", eastOfHer);

    const { state } = play(game, 1, walkingSouth);

    expect(distanceBetween(state.enemies[0].position, { x: 1377, y: 904 })).toBeCloseTo(0);
  });

  test.each(["pea", "broccoliStalk"] as const)("a %s cuts her path too", (kind) => {
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: CUTTER_ID }, kind, eastOfHer);

    const { state } = play(game, 1, walkingSouth);

    expect(state.enemies[0].position.y).toBeGreaterThan(904);
  });

  test("a vegetable that is not a runner walks straight at her", () => {
    // La tomate est déjà sur son côté, elle ne contourne pas la mascotte.
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: EAST_EVEN_ID }, "tomato", eastOfHer);

    const { state } = play(game, 1, walkingSouth);

    expect(state.enemies[0].position.y).toBeCloseTo(904);
  });

  test("a runner that can meet her in less than 1.5 s walks to the place where they meet", () => {
    // Elle marche de 4 vers le sud, la carotte de 3 : toutes deux sont en (904, 1104) 50 ticks plus tard.
    const game = gameWithCutter({ x: 904, y: 900 }, { x: 1054, y: 1104 });

    const { state } = play(game, 1, walkingSouth);

    expect(distanceBetween(state.enemies[0].position, { x: 1051, y: 1104 })).toBeCloseTo(0);
  });

  test("a runner slowed by the mayonnaise aims further ahead of her", () => {
    const gameWithoutMayo = gameWithCutter({ x: 904, y: 900 }, { x: 1054, y: 1104 });
    const game = { ...gameWithoutMayo, boostTicks: { mayo: 100, samurai: 0 } };

    const { state } = play(game, 1, walkingSouth);

    // Au pas de 1,2, la carotte ne rattrape plus la mascotte : elle vise la place où la mascotte sera dans 1,5 s, (904, 1264).
    expect(distanceBetween(state.enemies[0].position, { x: 1053.179, y: 1104.876 })).toBeCloseTo(0);
  });

  test("the place a runner aims at stays on the map", () => {
    // La mascotte, près du bord sud en (900, 1864), serait hors de la carte 1,5 s plus tard : la carotte vise (900, 1980).
    const game = gameWithCutter({ x: 900, y: 1860 }, { x: 1220, y: 1740 });

    const { state } = play(game, 1, walkingSouth);

    expect(distanceBetween(state.enemies[0].position, { x: 1217.6, y: 1741.8 })).toBeCloseTo(0);
  });

  test("a runner within 120 of her walks straight at her", () => {
    const game = gameWithCutter(bintjeAt, { x: 1020, y: 904 });

    const { state } = play(game, 1, walkingSouth);

    expect(distanceBetween(state.enemies[0].position, { x: 1017, y: 904 })).toBeCloseTo(0);
  });

  test("a runner 125 from her still cuts her path", () => {
    const game = gameWithCutter(bintjeAt, { x: 1025, y: 904 });

    const { state } = play(game, 1, walkingSouth);

    expect(state.enemies[0].position.y).toBeGreaterThan(904);
  });

  test("a runner walks straight at a mascot who stands still", () => {
    const game = gameWithCutter(bintjeAt, { x: 1380, y: 900 });

    const { state } = play(game, 1);

    expect(distanceBetween(state.enemies[0].position, { x: 1377, y: 900 })).toBeCloseTo(0);
  });

  test("no runner cuts her path before wave 3", () => {
    const game = { ...gameWithCutter(bintjeAt, eastOfHer), waveNumber: 2 };

    const { state } = play(game, 1, walkingSouth);

    expect(state.enemies[0].position.y).toBeCloseTo(904);
  });
});
