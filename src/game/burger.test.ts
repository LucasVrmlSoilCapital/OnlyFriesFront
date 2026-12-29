import { BURGER, ENEMIES, PLAYER } from "./config";
import { addEnemy, gameWithPlayerAt, IDLE, play } from "./testGames";

const throwAt = { x: 700, y: 500 };

describe("burger grenade", () => {
  test("a thrown burger lands on the target point and explodes there", () => {
    const game = gameWithPlayerAt({ x: 500, y: 500 });

    const thrown = play(game, 1, { ...IDLE, throwAt });
    const { state, events } = play(thrown.state, BURGER.flightTicks);

    expect(thrown.events).toContainEqual(expect.objectContaining({ type: "burgerThrown" }));
    expect(events).toEqual([{ type: "explosion", position: throwAt, radius: BURGER.blastRadius }]);
    expect(state.thrownBurgers).toEqual([]);
  });

  test("an explosion hurts every enemy in its radius and none outside", () => {
    const nearTarget = { x: throwAt.x + 40, y: throwAt.y };
    const otherSide = { x: throwAt.x - 40, y: throwAt.y };
    const farAway = { x: throwAt.x, y: throwAt.y + 400 };
    let game = gameWithPlayerAt({ x: 200, y: 500 });
    game = addEnemy(game, "broccoli", nearTarget);
    game = addEnemy(game, "broccoli", otherSide);
    game = addEnemy(game, "broccoli", farAway);

    const thrown = play(game, 1, { ...IDLE, throwAt });
    const { state } = play(thrown.state, BURGER.flightTicks);

    const healths = state.enemies.map((enemy) => enemy.health);
    const hurt = ENEMIES.broccoli.health - BURGER.damage;
    expect(healths).toEqual([hurt, hurt, ENEMIES.broccoli.health]);
  });

  test("a throw uses one burger, and holding the button throws at a limited rate", () => {
    const game = gameWithPlayerAt({ x: 500, y: 500 });

    const { state } = play(game, BURGER.cooldownTicks, { ...IDLE, throwAt });

    expect(state.player.burgerCount).toBe(PLAYER.startingBurgers - 1);
  });

  test("the player cannot throw without a burger", () => {
    const start = gameWithPlayerAt({ x: 500, y: 500 });
    const game = { ...start, player: { ...start.player, burgerCount: 0 } };

    const { state, events } = play(game, 1, { ...IDLE, throwAt });

    expect(state.thrownBurgers).toEqual([]);
    expect(events).toEqual([]);
  });
});
