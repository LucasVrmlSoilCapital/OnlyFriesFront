import { ENEMIES } from "./config";
import { countInWave } from "./testGames";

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
