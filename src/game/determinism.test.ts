import { createGame } from "./createGame";
import { stepGame } from "./stepGame";
import { MoveDirection, TickInput } from "./state";

const SQUARE_WALK: MoveDirection[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];
const CORNERS = [
  { x: 0, y: 0 },
  { x: 1000, y: 0 },
  { x: 1000, y: 1000 },
  { x: 0, y: 1000 },
];

// One minute of play: the mascot runs in a square, shoots toward one corner then the other and sometimes throws a
// burger.
const INPUTS: TickInput[] = Array.from({ length: 3600 }, (_, tick) => ({
  move: SQUARE_WALK[Math.floor(tick / 45) % SQUARE_WALK.length],
  shootAt: CORNERS[Math.floor(tick / 20) % CORNERS.length],
  isAutoShot: tick % 900 >= 600,
  isSprintKeyHeld: tick % 300 < 60,
  isReloadKeyPressed: tick % 500 === 499,
  throwAt: tick % 600 === 599 ? { x: 500, y: 500 } : null,
}));

const playInputs = (seed: number) => INPUTS.reduce((state, input) => stepGame(state, input).state, createGame(seed));

describe("determinism", () => {
  test("the same seed and the same inputs give the same game", () => {
    const first = playInputs(42);
    const second = playInputs(42);

    expect(second).toEqual(first);
    expect(first.cholesterolScore).toBeGreaterThan(0);
  });

  test("another seed gives another game", () => {
    const first = playInputs(42);
    const second = playInputs(43);

    expect(second.enemies).not.toEqual(first.enemies);
  });

  test("each step advances the game by one tick", () => {
    const { state } = stepGame(createGame(42), INPUTS[0]);

    expect(state.tick).toBe(1);
  });
});
