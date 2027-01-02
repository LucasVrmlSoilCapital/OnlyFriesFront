import { PLAYER, SPRINT, TICKS_PER_SECOND } from "./config";
import { GameState, TickInput } from "./state";
import { gameWithPlayerAt, gameWithUpgrades, IDLE, play } from "./testGames";

const start = { x: 100, y: 880 };
const walking: TickInput = { ...IDLE, move: { x: 1, y: 0 } };
const sprinting: TickInput = { ...walking, isSprintKeyHeld: true };

const distanceCovered = (game: GameState, ticks: number, input: TickInput): number =>
  play(game, ticks, input).state.player.position.x - game.player.position.x;

// The mascot has run until the gauge was empty, then comes back to her starting point.
const exhaustedGame = (): GameState => {
  const { state } = play(gameWithPlayerAt(start), 2 * TICKS_PER_SECOND, sprinting);

  return { ...state, player: { ...state.player, position: start } };
};

describe("the sprint", () => {
  test("runs at 1.8 times the walking speed while held", () => {
    const covered = distanceCovered(gameWithPlayerAt(start), 10, sprinting);

    expect(covered).toBeCloseTo(10 * 1.8 * PLAYER.speed);
  });

  test("a full gauge holds two seconds of running, then the mascot walks", () => {
    const covered = distanceCovered(gameWithPlayerAt(start), 3 * TICKS_PER_SECOND, sprinting);

    expect(covered).toBeCloseTo(2 * TICKS_PER_SECOND * 1.8 * PLAYER.speed + TICKS_PER_SECOND * PLAYER.speed);
  });

  test("an empty gauge refills in six seconds once the key is released", () => {
    const almostFull = play(exhaustedGame(), 6 * TICKS_PER_SECOND - 1, walking).state;
    const full = play(almostFull, 1, walking).state;
    const runFrom = (game: GameState) => ({ ...game, player: { ...game.player, position: start } });

    const covered = distanceCovered(runFrom(full), 2 * TICKS_PER_SECOND, sprinting);

    expect(covered).toBeCloseTo(2 * TICKS_PER_SECOND * 1.8 * PLAYER.speed);
    expect(almostFull.player.sprintGauge).toBeLessThan(full.player.sprintGauge);
  });

  test("with the pili-pili, an empty gauge takes nine seconds to refill", () => {
    const exhausted = gameWithUpgrades(exhaustedGame(), { piliPili: 1 });

    const afterSixSeconds = play(exhausted, 6 * TICKS_PER_SECOND, walking).state;
    const almostFull = play(exhausted, 9 * TICKS_PER_SECOND - 1, walking).state;
    const full = play(almostFull, 1, walking).state;

    expect(afterSixSeconds.player.sprintGauge).toBeCloseTo((6 / 9) * SPRINT.refillTicks);
    expect(almostFull.player.sprintGauge).toBeLessThan(SPRINT.refillTicks - 0.5);
    expect(full.player.sprintGauge).toBeCloseTo(SPRINT.refillTicks);
  });

  test("the gauge does not refill while the key stays held", () => {
    const held = play(exhaustedGame(), 6 * TICKS_PER_SECOND, sprinting).state;

    expect(held.player.sprintGauge).toBe(0);
  });

  test("holding the key without moving costs nothing", () => {
    const game = gameWithPlayerAt(start);

    const { state } = play(game, TICKS_PER_SECOND, { ...IDLE, isSprintKeyHeld: true });

    expect(state.player.sprintGauge).toBe(game.player.sprintGauge);
  });
});
