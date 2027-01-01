import { createGame, ENEMIES, KETCHUP, SPRINT, TICKS_PER_SECOND } from "../../game";
import { addEnemy } from "../../game/testGames";
import { statsOf } from "./stats";

describe("the figures shown during a game", () => {
  test("each boost at work shows with the seconds it has left, rounded up", () => {
    const game = createGame(1);
    const boostTicks = { mayo: 0, samurai: 2 * TICKS_PER_SECOND + 1 };

    const { boosts } = statsOf({ ...game, boostTicks });

    expect(boosts).toEqual([{ kind: "samurai", secondsLeft: 3 }]);
  });

  test("a used pickle shows the seconds before its return, rounded up", () => {
    const game = createGame(1);
    const player = { ...game.player, pickleReturnTicks: 2 * TICKS_PER_SECOND + 1 };

    const { pickleReturnSeconds } = statsOf({ ...game, player });

    expect(pickleReturnSeconds).toBe(3);
  });

  test("the life of the boss shows while it stands", () => {
    const escorted = addEnemy(createGame(1), "broccoli", { x: 900, y: 900 });
    const game = addEnemy(escorted, "sprout", { x: 100, y: 100 });
    const [broccoli, sprout] = game.enemies;
    const wounded = { ...game, enemies: [broccoli, { ...sprout, health: 25 }] };

    const { bosses } = statsOf(wounded);

    expect(bosses).toEqual([{ kind: "sprout", health: 25, maxHealth: ENEMIES.sprout.health }]);
  });

  test("the life of each boss shows while the two stand", () => {
    const withSprout = addEnemy(createGame(1), "sprout", { x: 100, y: 100 });
    const game = addEnemy(withSprout, "endive", { x: 900, y: 900 });
    const [sprout, endive] = game.enemies;
    const wounded = { ...game, enemies: [{ ...sprout, health: 25 }, { ...endive, health: 70 }] };

    const { bosses } = statsOf(wounded);

    expect(bosses).toEqual([
      { kind: "sprout", health: 25, maxHealth: ENEMIES.sprout.health },
      { kind: "endive", health: 70, maxHealth: ENEMIES.endive.health },
    ]);
  });

  test("no boss life shows without a boss", () => {
    const game = addEnemy(createGame(1), "broccoli", { x: 100, y: 100 });

    const { bosses } = statsOf(game);

    expect(bosses).toEqual([]);
  });

  test("the shots left in the pot show, with no reload running", () => {
    const game = createGame(1);
    const player = { ...game.player, shotsLeft: 7 };

    const { shotsLeft, reloadPercent } = statsOf({ ...game, player });

    expect(shotsLeft).toBe(7);
    expect(reloadPercent).toBeNull();
  });

  test("a running reload shows how far it is as a percentage, in steps of ten", () => {
    const game = createGame(1);
    const player = { ...game.player, shotsLeft: 0, reloadTicksLeft: (KETCHUP.reloadTicks * 3) / 4 };

    const { reloadPercent } = statsOf({ ...game, player });

    expect(reloadPercent).toBe(30);
  });

  test("a reload of the big pot is measured against its longer time", () => {
    const game = createGame(1);
    const player = { ...game.player, shotsLeft: 0, reloadTicksLeft: 0.75 * TICKS_PER_SECOND };
    const upgrades = { ...game.upgrades, bigPot: 1 };

    const { reloadPercent } = statsOf({ ...game, player, upgrades });

    expect(reloadPercent).toBe(50);
  });

  test("the sprint gauge shows as a percentage, in steps of five", () => {
    const game = createGame(1);
    const player = { ...game.player, sprintGauge: SPRINT.refillTicks / 3 };

    const { sprintPercent } = statsOf({ ...game, player });

    expect(sprintPercent).toBe(35);
  });
});
