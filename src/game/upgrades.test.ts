import { ENEMIES, KETCHUP, TICKS_PER_SECOND, UPGRADES } from "./config";
import { GameState } from "./state";
import { addEnemy, gameWithPlayerAt, IDLE, play } from "./testGames";

const center = { x: 500, y: 500 };
const east = { x: 800, y: 500 };

// Le boss à un tir de sa fin, et une carotte loin qui retient la vague suivante.
const bossAboutToFall = (): GameState => {
  const start = gameWithPlayerAt(center);
  const player = { ...start.player, protectedTicks: 100_000 };
  const game = addEnemy(addEnemy({ ...start, player, waveNumber: 5 }, "sprout", east), "carrot", { x: 1900, y: 1900 });
  const [boss, carrot] = game.enemies;

  return { ...game, enemies: [{ ...boss, health: KETCHUP.damage, hasCalledGuard: true, jump: null }, carrot] };
};

const beatTheBoss = () => play(bossAboutToFall(), 30, { ...IDLE, shootAt: east }).state;

describe("after a boss is beaten", () => {
  test("the game goes on for a moment, then waits for the player to pick an upgrade", () => {
    const justFallen = beatTheBoss();

    const waiting = play(justFallen, UPGRADES.offerDelayTicks).state;
    const later = play(waiting, 10 * TICKS_PER_SECOND).state;

    expect(justFallen.upgradeOfferTicks).toBeGreaterThan(0);
    expect(waiting.upgradeOfferTicks).toBe(0);
    expect(later).toEqual(waiting);
  });

  test("the picked upgrade is kept and the game goes on", () => {
    const waiting = play(beatTheBoss(), UPGRADES.offerDelayTicks).state;

    const picked = play(waiting, 1, { ...IDLE, chosenUpgrade: "sprint" }).state;
    const { state } = play(picked, 1);

    expect(picked.upgrades).toEqual({ multiShot: 0, blast: 0, sprint: 1 });
    expect(state.tick).toBe(waiting.tick + 1);
    expect(state.upgradeOfferTicks).toBeNull();
  });

  test("no upgrade is offered for an ordinary enemy", () => {
    const game = addEnemy(gameWithPlayerAt(center), "carrot", east);
    const weakened = { ...game, enemies: [{ ...game.enemies[0], health: KETCHUP.damage }] };

    const { state } = play(weakened, 30, { ...IDLE, shootAt: east });

    expect(state.cholesterolScore).toBe(ENEMIES.carrot.points);
    expect(state.upgradeOfferTicks).toBeNull();
  });

  test("a choice made while no upgrade is offered changes nothing", () => {
    const { state } = play(gameWithPlayerAt(center), 1, { ...IDLE, chosenUpgrade: "blast" });

    expect(state.upgrades).toEqual({ multiShot: 0, blast: 0, sprint: 0 });
  });
});
