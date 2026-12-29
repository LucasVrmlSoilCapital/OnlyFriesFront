import { createGame, TICKS_PER_SECOND } from "../../game";
import { statsOf } from "./stats";

describe("the figures shown during a game", () => {
  test("each boost at work shows with the seconds it has left, rounded up", () => {
    const game = createGame(1);
    const boostTicks = { mayo: 0, samurai: 2 * TICKS_PER_SECOND + 1 };

    const { boosts } = statsOf({ ...game, boostTicks });

    expect(boosts).toEqual([{ kind: "samurai", secondsLeft: 3 }]);
  });
});
