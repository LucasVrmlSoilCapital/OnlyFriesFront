import { highestPointsPerSecond } from "./scoreLimit";

describe("score limit", () => {
  test("the score limit is the fastest triple shot on the most rewarding enemy, doubled for the burgers", () => {
    // Sauce samouraï : 12 tirs de trois giclées d'un point de dégât par seconde. Piment : 30 points pour 4 points de vie.
    expect(highestPointsPerSecond()).toBe(540);
  });
});
