import { BOOSTS, CHILI_DASH, ENEMIES } from "./config";
import { GameState } from "./state";
import { addEnemy, gameWithPlayerAt, kindsAtWave, play } from "./testGames";

const center = { x: 500, y: 500 };
const inRange = { x: 500 + CHILI_DASH.range - 20, y: 500 };
const { windupTicks, dashTicks, dashSpeed, restTicks } = CHILI_DASH;

// La vague suivante est loin : seul le piment de l'arrangement bouge.
const chiliFacingMascot = (): GameState =>
  addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "chili", inRange);

const movePlayerTo = (game: GameState, position: { x: number; y: number }): GameState => ({
  ...game,
  player: { ...game.player, position },
});

const chiliPosition = (game: GameState) => game.enemies[0].position;

describe("the chili", () => {
  test("stops to wind up when the mascot is in range", () => {
    const { state } = play(chiliFacingMascot(), windupTicks);

    expect(chiliPosition(state)).toEqual(inRange);
  });

  test("then dashes where the mascot stood, even after it stepped aside", () => {
    const windingUp = play(chiliFacingMascot(), windupTicks).state;
    const steppedAside = movePlayerTo(windingUp, { x: 500, y: 700 });

    const { state } = play(steppedAside, dashTicks);

    expect(chiliPosition(state).x).toBeCloseTo(inRange.x - dashTicks * dashSpeed);
    expect(chiliPosition(state).y).toBeCloseTo(inRange.y);
    expect(state.player.vitamins).toBe(0);
  });

  test("hits a mascot that stays in its way", () => {
    const { state } = play(chiliFacingMascot(), windupTicks + dashTicks);

    expect(state.player.vitamins).toBe(ENEMIES.chili.contactDamage);
  });

  test("walks for a while before it dashes again", () => {
    const dashed = play(chiliFacingMascot(), windupTicks + dashTicks).state;
    const farFromChili = movePlayerTo(dashed, { x: chiliPosition(dashed).x, y: 700 });

    const { state } = play(farFromChili, restTicks - 1);

    expect(chiliPosition(state).y - chiliPosition(dashed).y).toBeCloseTo((restTicks - 1) * ENEMIES.chili.speed);
  });

  test("is slowed by the mayonnaise while it dashes", () => {
    const windingUp = play(chiliFacingMascot(), windupTicks).state;
    const inMayo = { ...windingUp, boostTicks: { mayo: 1000, samurai: 0 } };

    const { state } = play(inMayo, 1);

    expect(inRange.x - chiliPosition(state).x).toBeCloseTo(dashSpeed * BOOSTS.mayo.enemySpeedFactor);
  });

  test("arrives at the seventh wave", () => {
    expect(kindsAtWave(6)).not.toContain("chili");
    expect(kindsAtWave(7)).toContain("chili");
  });
});
