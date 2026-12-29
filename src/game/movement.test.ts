import { MAP, PLAYER } from "./config";
import { gameWithPlayerAt, IDLE, play } from "./testGames";

describe("player movement", () => {
  test("the player moves at its speed in the direction of the input", () => {
    const game = gameWithPlayerAt({ x: 500, y: 500 });

    const { state } = play(game, 10, { ...IDLE, move: { x: -1, y: 0 } });

    expect(state.player.position).toEqual({ x: 500 - 10 * PLAYER.speed, y: 500 });
  });

  test("the player moves no faster diagonally than straight", () => {
    const game = gameWithPlayerAt({ x: 500, y: 500 });

    const { state } = play(game, 1, { ...IDLE, move: { x: 1, y: -1 } });

    const step = PLAYER.speed / Math.sqrt(2);
    expect(state.player.position.x).toBeCloseTo(500 + step);
    expect(state.player.position.y).toBeCloseTo(500 - step);
  });

  test("the player cannot leave the map", () => {
    const game = gameWithPlayerAt({ x: 30, y: MAP.height - 10 });

    const { state } = play(game, 60, { ...IDLE, move: { x: -1, y: 1 } });

    expect(state.player.position).toEqual({ x: PLAYER.radius, y: MAP.height - PLAYER.radius });
  });

  test("a prop stops the player that walks into it", () => {
    const barrel = MAP.props[0];
    const game = gameWithPlayerAt({ x: barrel.position.x - 100, y: barrel.position.y });

    const { state } = play(game, 60, { ...IDLE, move: { x: 1, y: 0 } });

    expect(state.player.position).toEqual({
      x: barrel.position.x - barrel.radius - PLAYER.radius,
      y: barrel.position.y,
    });
  });
});
