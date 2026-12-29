import { CORN_KERNEL, ENEMIES, PLAYER, VITAMINS } from "./config";
import { addEnemy, gameWithPlayerAt, IDLE, play } from "./testGames";

const center = { x: 500, y: 500 };

describe("vitamins", () => {
  test("an enemy that touches the player fills the vitamin bar", () => {
    const game = addEnemy(gameWithPlayerAt(center), "carrot", { x: 510, y: 500 });

    const { state, events } = play(game, 1);

    expect(state.player.vitamins).toBe(ENEMIES.carrot.contactDamage);
    expect(events).toEqual([{ type: "playerHit", damage: ENEMIES.carrot.contactDamage }]);
  });

  test("a kernel that touches the player fills the vitamin bar and disappears", () => {
    const start = gameWithPlayerAt(center);
    const kernel = { id: 90, kind: "kernel" as const, position: { x: 530, y: 500 }, velocity: { x: -CORN_KERNEL.speed, y: 0 } };
    const game = { ...start, enemyShots: [kernel] };

    const { state } = play(game, 3);

    expect(state.player.vitamins).toBe(CORN_KERNEL.damage);
    expect(state.enemyShots).toEqual([]);
  });

  test("an enemy that touches the player hits harder at a later wave", () => {
    const game = addEnemy({ ...gameWithPlayerAt(center), waveNumber: 11 }, "carrot", { x: 510, y: 500 });

    const { state } = play(game, 1);

    expect(state.player.vitamins).toBe(23);
  });

  test("a kernel hits harder at a later wave", () => {
    const start = { ...gameWithPlayerAt(center), waveNumber: 11 };
    const kernel = { id: 90, kind: "kernel" as const, position: { x: 530, y: 500 }, velocity: { x: -CORN_KERNEL.speed, y: 0 } };

    const { state } = play({ ...start, enemyShots: [kernel] }, 3);

    expect(state.player.vitamins).toBe(28);
  });

  test("the player is protected for a short time after a hit", () => {
    const game = addEnemy(gameWithPlayerAt(center), "carrot", { x: 510, y: 500 });

    const protectedRun = play(game, PLAYER.protectionTicks);
    const nextTick = play(protectedRun.state, 1);

    expect(protectedRun.state.player.vitamins).toBe(ENEMIES.carrot.contactDamage);
    expect(nextTick.state.player.vitamins).toBe(2 * ENEMIES.carrot.contactDamage);
  });

  test("a full vitamin bar ends the game", () => {
    const start = addEnemy(gameWithPlayerAt(center), "carrot", { x: 510, y: 500 });
    const game = { ...start, player: { ...start.player, vitamins: VITAMINS.full - 1 } };

    const { state, events } = play(game, 1);

    expect(state.player.vitamins).toBe(VITAMINS.full);
    expect(state.isOver).toBe(true);
    expect(events).toContainEqual({ type: "gameOver", score: 0 });
  });

  test("nothing happens any more once the game is over", () => {
    const game = { ...gameWithPlayerAt(center), isOver: true };

    const { state, events } = play(game, 5, { ...IDLE, move: { x: 1, y: 0 }, shootAt: { x: 900, y: 500 } });

    expect(state).toEqual(game);
    expect(events).toEqual([]);
  });
});
