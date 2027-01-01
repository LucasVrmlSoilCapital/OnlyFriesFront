import { BOOSTS, ENEMIES, KETCHUP, MAP } from "./config";
import { addEnemy, gameWithPlayerAt, gameWithUpgrades, gameWithWeapon, IDLE, play } from "./testGames";

describe("ketchup shots", () => {
  test("a shot flies from the player toward the target point", () => {
    const game = gameWithPlayerAt({ x: 500, y: 500 });

    const { state } = play(game, 1, { ...IDLE, shootAt: { x: 800, y: 500 } });

    expect(state.shots).toHaveLength(1);
    expect(state.shots[0].position).toEqual({ x: 500 + KETCHUP.speed, y: 500 });
  });

  test("the player shoots at a limited rate while the trigger is held", () => {
    const game = gameWithPlayerAt({ x: 500, y: 500 });

    const { events } = play(game, 3 * KETCHUP.cooldownTicks, { ...IDLE, shootAt: { x: 800, y: 500 } });

    expect(events.filter((event) => event.type === "shotFired")).toHaveLength(3);
  });

  test("automatic shooting fires at two thirds of the pace of the mouse", () => {
    const game = gameWithPlayerAt({ x: 500, y: 500 });

    const { events } = play(game, 30 * KETCHUP.cooldownTicks, { ...IDLE, shootAt: { x: 800, y: 500 }, isAutoShot: true });

    expect(events.filter((event) => event.type === "shotFired")).toHaveLength(20);
  });

  test("automatic shooting keeps the two thirds under the samurai sauce", () => {
    const start = gameWithPlayerAt({ x: 500, y: 500 });
    const game = { ...start, boostTicks: { ...start.boostTicks, samurai: 1000 } };

    const { events } = play(game, 30 * BOOSTS.samurai.cooldownTicks, { ...IDLE, shootAt: { x: 800, y: 500 }, isAutoShot: true });

    expect(events.filter((event) => event.type === "shotFired")).toHaveLength(20);
  });

  test("the Pic à frites fires half as often as the ketchup", () => {
    const game = gameWithWeapon(gameWithPlayerAt({ x: 500, y: 500 }), "picAFrites");

    const { events } = play(game, 6 * KETCHUP.cooldownTicks, { ...IDLE, shootAt: { x: 800, y: 500 } });

    expect(events.filter((event) => event.type === "shotFired")).toHaveLength(3);
  });

  test("the Pic à frites fires half as often under the samurai sauce too", () => {
    const start = gameWithWeapon(gameWithPlayerAt({ x: 500, y: 500 }), "picAFrites");
    const game = { ...start, boostTicks: { ...start.boostTicks, samurai: 1000 } };

    const { events } = play(game, 30 * BOOSTS.samurai.cooldownTicks, { ...IDLE, shootAt: { x: 800, y: 500 } });

    expect(events.filter((event) => event.type === "shotFired")).toHaveLength(15);
  });

  test("automatic shooting fires the Pic à frites at two thirds of the pace of the mouse", () => {
    const game = gameWithWeapon(gameWithPlayerAt({ x: 500, y: 500 }), "picAFrites");

    const { events } = play(game, 30 * KETCHUP.cooldownTicks, { ...IDLE, shootAt: { x: 800, y: 500 }, isAutoShot: true });

    expect(events.filter((event) => event.type === "shotFired")).toHaveLength(10);
  });

  test("a shot that touches an enemy hurts it and disappears", () => {
    const game = addEnemy(gameWithPlayerAt({ x: 500, y: 500 }), "broccoli", { x: 600, y: 500 });

    const fired = play(game, 1, { ...IDLE, shootAt: { x: 600, y: 500 } });
    const { state, events } = play(fired.state, 30);

    expect(state.enemies[0].health).toBe(ENEMIES.broccoli.health - KETCHUP.damage);
    expect(state.shots).toEqual([]);
    expect(events).toContainEqual(expect.objectContaining({ type: "enemyHit", enemyId: state.enemies[0].id }));
  });

  test("a squirt takes twice as much life with the salt", () => {
    const gameWithSalt = gameWithUpgrades(gameWithPlayerAt({ x: 500, y: 500 }), { salt: 1 });
    const game = addEnemy(gameWithSalt, "broccoli", { x: 600, y: 500 });

    const fired = play(game, 1, { ...IDLE, shootAt: { x: 600, y: 500 } });
    const { state } = play(fired.state, 30);

    expect(state.enemies[0].health).toBe(ENEMIES.broccoli.health - 2);
  });

  test("a prop stops a shot before the enemy behind it", () => {
    const barrel = MAP.props[0];
    const behindBarrel = { x: barrel.position.x + 100, y: barrel.position.y };
    const inFrontOfBarrel = { x: barrel.position.x - 100, y: barrel.position.y };
    const game = addEnemy(gameWithPlayerAt(inFrontOfBarrel), "broccoli", behindBarrel);

    const fired = play(game, 1, { ...IDLE, shootAt: behindBarrel });
    const { state } = play(fired.state, 20);

    expect(state.enemies[0].health).toBe(ENEMIES.broccoli.health);
    expect(state.shots).toEqual([]);
  });

  test("a shot that leaves the map disappears", () => {
    const game = gameWithPlayerAt({ x: 40, y: 500 });

    const fired = play(game, 1, { ...IDLE, shootAt: { x: 0, y: 500 } });
    const { state } = play(fired.state, 10);

    expect(state.shots).toEqual([]);
  });

  test("a shot aimed exactly at the player is not fired", () => {
    const game = gameWithPlayerAt({ x: 500, y: 500 });

    const { state, events } = play(game, 1, { ...IDLE, shootAt: { x: 500, y: 500 } });

    expect(state.shots).toEqual([]);
    expect(events).toEqual([]);
  });
});
