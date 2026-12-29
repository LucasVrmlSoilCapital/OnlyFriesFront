import { highestPointsPerSecond } from "./scoreLimit";

describe("score limit", () => {
  test("the score limit is the fastest sauce on the most rewarding enemy, doubled for the burgers", () => {
    // Sauce samouraï : 12 tirs d'un point de dégât par seconde. Maïs : 20 points pour 3 points de vie.
    expect(highestPointsPerSecond()).toBe(160);
  });
});
