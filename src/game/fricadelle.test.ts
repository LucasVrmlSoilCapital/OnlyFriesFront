import { ENEMIES, MAP, UPGRADES } from "./config";
import { distanceBetween } from "./geometry";
import { addEnemy, gameAwaitingOffer, gameWithPlayerAt, gameWithWeapon, IDLE, movePlayerTo, play } from "./testGames";
import { GameState } from "./state";

const center = { x: 500, y: 500 };
const east = { x: 800, y: 500 };
const gameWithFricadelle = gameWithWeapon({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "fricadelle");
const OUTWARD_TICKS = UPGRADES.fricadelle.reach / UPGRADES.fricadelle.speed;

// Le tir du premier tick vers l'est, puis la gâchette lâchée.
const throwEast = (game: GameState): GameState => play(game, 1, { ...IDLE, shootAt: east }).state;

describe("the Fricadelle thrown", () => {
  test("is one shot that flies as far as its reach, past a closer aimed point", () => {
    const thrown = play(gameWithFricadelle, 1, { ...IDLE, shootAt: { x: 600, y: 500 } }).state;

    const { state } = play(thrown, OUTWARD_TICKS - 1);

    expect(state.shots).toHaveLength(1);
    expect(state.shots[0].position).toEqual({ x: center.x + UPGRADES.fricadelle.reach, y: 500 });
  });

  test("flies back into her hand once at its reach", () => {
    const atReach = play(throwEast(gameWithFricadelle), OUTWARD_TICKS - 1).state;

    const onTheWayBack = play(atReach, 10).state;
    const { state } = play(onTheWayBack, OUTWARD_TICKS);

    expect(onTheWayBack.shots[0].position.x).toBeLessThan(atReach.shots[0].position.x);
    expect(state.shots).toEqual([]);
  });

  test("flies back to her wherever she moved", () => {
    const atReach = play(throwEast(gameWithFricadelle), OUTWARD_TICKS - 1).state;
    const newPlace = { x: 500, y: 900 };

    const { state } = play(movePlayerTo(atReach, newPlace), 20);

    const [fricadelle] = state.shots;
    const distanceBefore = distanceBetween(atReach.shots[0].position, newPlace);
    expect(distanceBetween(fricadelle.position, newPlace)).toBeCloseTo(distanceBefore - 20 * UPGRADES.fricadelle.speed);
  });
});

describe("the vegetables the Fricadelle goes through", () => {
  const gameWithTwoOnions = addEnemy(addEnemy(gameWithFricadelle, "onion", { x: 650, y: 500 }), "onion", { x: 750, y: 500 });
  // Le temps de l'aller et du retour.
  const wholeFlightTicks = 2 * OUTWARD_TICKS;

  test("are each hurt on the way out", () => {
    const { state } = play(throwEast(gameWithTwoOnions), OUTWARD_TICKS - 1);

    const hurtOnce = ENEMIES.onion.health - UPGRADES.fricadelle.damage;
    expect(state.enemies.map((enemy) => enemy.health)).toEqual([hurtOnce, hurtOnce]);
  });

  test("are each hurt again on the way back", () => {
    const { state } = play(throwEast(gameWithTwoOnions), wholeFlightTicks);

    const hurtTwice = ENEMIES.onion.health - 2 * UPGRADES.fricadelle.damage;
    expect(state.enemies.map((enemy) => enemy.health)).toEqual([hurtTwice, hurtTwice]);
  });

  test("are hurt on the way back when they stand between its far end and where she moved", () => {
    const atReach = play(throwEast(gameWithFricadelle), OUTWARD_TICKS - 1).state;
    const moved = movePlayerTo(atReach, { x: 900, y: 900 });
    const game = addEnemy(moved, "onion", { x: 900, y: 700 });

    const { state } = play(game, wholeFlightTicks);

    expect(state.enemies[0].health).toBe(ENEMIES.onion.health - UPGRADES.fricadelle.damage);
  });

  test("are hurt behind a prop, which the fricadelle flies over", () => {
    const barrel = MAP.props[0];
    const behindBarrel = { x: barrel.position.x + 100, y: barrel.position.y };
    const inFrontOfBarrel = { x: barrel.position.x - 100, y: barrel.position.y };
    const game = addEnemy(gameWithWeapon(gameWithPlayerAt(inFrontOfBarrel), "fricadelle"), "onion", behindBarrel);

    const thrown = play(game, 1, { ...IDLE, shootAt: behindBarrel }).state;
    const { state } = play(thrown, 20);

    expect(state.enemies[0].health).toBeLessThan(ENEMIES.onion.health);
  });
});

describe("the mascot that holds the Fricadelle", () => {
  const holdingTheTrigger = { ...IDLE, shootAt: east };
  const shotsFiredIn = (ticks: number, game: GameState) =>
    play(game, ticks, holdingTheTrigger).events.filter((event) => event.type === "shotFired").length;

  test("throws again only once the fricadelle is back in her hand", () => {
    // Le retour est plus court que l'aller : la mascotte attrape la fricadelle dès qu'elle la touche, avant que la
    // fricadelle revienne à son point de départ.
    const shotsBeforeItIsBack = shotsFiredIn(2 * OUTWARD_TICKS - 5, gameWithFricadelle);
    const shotsOnceItIsBack = shotsFiredIn(2 * OUTWARD_TICKS, gameWithFricadelle);

    expect(shotsBeforeItIsBack).toBe(1);
    expect(shotsOnceItIsBack).toBe(2);
  });

  test("under automatic shooting, throws it again as soon as it is back", () => {
    const { events } = play(gameWithFricadelle, 2 * OUTWARD_TICKS, { ...holdingTheTrigger, isAutoShot: true });

    expect(events.filter((event) => event.type === "shotFired")).toHaveLength(2);
  });

  test("has no pot: throwing takes nothing from it and starts no reload", () => {
    const game = { ...gameWithFricadelle, player: { ...gameWithFricadelle.player, shotsLeft: 1 } };

    const { state, events } = play(game, 1, holdingTheTrigger);

    expect(state.player.shotsLeft).toBe(1);
    expect(events.map((event) => event.type)).not.toContain("reloadStarted");
  });

  test("does nothing with the reload key", () => {
    const game = { ...gameWithFricadelle, player: { ...gameWithFricadelle.player, shotsLeft: 5 } };

    const { state, events } = play(game, 1, { ...IDLE, isReloadKeyPressed: true });

    expect(state.player.reloadTicksLeft).toBe(0);
    expect(events).toEqual([]);
  });

  test("stops the reload under way when she takes it", () => {
    const start = gameAwaitingOffer(gameWithPlayerAt(center), ["fricadelle"]);
    const reloading = { ...start, player: { ...start.player, shotsLeft: 0, reloadTicksLeft: 30 } };

    const { state } = play(reloading, 1, { ...IDLE, chosenUpgrade: "fricadelle" });

    expect(state.player.reloadTicksLeft).toBe(0);
  });
});

describe("the Fricadelle under the samurai sauce", () => {
  test("flies faster", () => {
    const game = { ...gameWithFricadelle, boostTicks: { ...gameWithFricadelle.boostTicks, samurai: 1000 } };

    const { state } = play(game, 10, { ...IDLE, shootAt: east });

    expect(state.shots[0].position.x).toBe(center.x + 10 * UPGRADES.fricadelle.samuraiSpeed);
  });
});
