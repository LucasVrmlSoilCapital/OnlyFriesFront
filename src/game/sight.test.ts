import { sightCenter } from "./sight";

describe("what the player sees", () => {
  test("the view is centred on the mascot away from the edges", () => {
    expect(sightCenter({ x: 900, y: 1200 })).toEqual({ x: 900, y: 1200 });
  });

  test("the view stops before the edges of the map", () => {
    expect(sightCenter({ x: 20, y: 1990 })).toEqual({ x: 300, y: 1700 });
  });
});
