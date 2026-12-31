import { ENEMIES } from "./config";
import { createGame } from "./createGame";
import { countInWave, playWaveAt, distanceWalkedTowardsPlayer } from "./testGames";

test("a garlic has 22 of radius, 6 of life, a speed of 1.2, 10 vitamins by contact and 30 points", () => {
  expect(ENEMIES.garlic).toMatchObject({ radius: 22, health: 6, speed: 1.2, contactDamage: 10, points: 30 });
});

describe("the garlic in the waves", () => {
  test("first comes at the thirteenth wave, one of them", () => {
    expect(countInWave(12, "garlic")).toBe(0);
    expect(countInWave(13, "garlic")).toBe(1);
  });

  test("comes half a garlic more at each later wave", () => {
    expect(countInWave(14, "garlic")).toBe(1);
    expect(countInWave(16, "garlic")).toBe(2);
    expect(countInWave(17, "garlic")).toBe(3);
  });

  test("never replaces the bosses of a wave", () => {
    expect(countInWave(15, "garlic")).toBe(0);
    expect(countInWave(20, "garlic")).toBe(0);
  });
});

describe("the order the vegetables walk in", () => {
  /** Les sortes d'ennemis en place à l'arrivée de la vague, sans celles qui attendent une place. */
  const kindsInPlaceAt = (wave: number) => playWaveAt(createGame(1).player.position, wave).state.enemies.map((enemy) => enemy.kind);

  test("the mushroom walks in first from its wave, although the wave does not all fit", () => {
    const { state } = playWaveAt(createGame(1).player.position, 11);

    expect(state.waitingEnemies.length).toBeGreaterThan(0);
    expect(state.enemies[0].kind).toBe("mushroom");
  });

  test("the garlic walks in with the mushroom, ahead of the crowd", () => {
    expect(kindsInPlaceAt(13).slice(0, 4)).toEqual(["mushroom", "mushroom", "garlic", "carrot"]);
  });

  test("a wave without mushroom or garlic walks in in the order its kinds first came", () => {
    const kindsInOrder = Array.from(new Set(kindsInPlaceAt(8)));

    expect(kindsInOrder).toEqual(["carrot", "broccoli", "corn", "tomato", "peapod", "chili", "onion"]);
  });
});

const center = { x: 500, y: 500 };

describe("the garlic that stays behind", () => {
  test("walks towards Bintje while it is farther than 350", () => {
    expect(distanceWalkedTowardsPlayer("garlic", { playerAt: center, distance: 500, ticks: 30 })).toBeCloseTo(30 * ENEMIES.garlic.speed);
  });

  test("holds its place once it is at 350 from her", () => {
    expect(distanceWalkedTowardsPlayer("garlic", { playerAt: center, distance: 360, ticks: 30 })).toBeCloseTo(10);
  });

  test("does not flee when she comes closer", () => {
    expect(distanceWalkedTowardsPlayer("garlic", { playerAt: center, distance: 200, ticks: 30 })).toBe(0);
  });
});
