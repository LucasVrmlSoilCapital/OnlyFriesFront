import { ENEMIES, MAP, UPGRADES } from "./config";
import { distanceBetween } from "./geometry";
import { addEnemy, gameAwaitingOffer, gameWithPlayerAt, gameWithUpgrades, gameWithWeapon, IDLE, movePlayerTo, play } from "./testGames";
import { GameState } from "./state";

const center = { x: 500, y: 500 };
const east = { x: 800, y: 500 };
const gameWithFricadelle = gameWithWeapon({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "fricadelle");
const OUTWARD_TICKS = Math.ceil(UPGRADES.fricadelle.reach / UPGRADES.fricadelle.speed);

// The first tick's shot to the east, then the trigger released.
const throwEast = (game: GameState): GameState => play(game, 1, { ...IDLE, shootAt: east }).state;

describe("the Fricadelle thrown", () => {
  test("is one shot that flies as far as its reach, past a closer aimed point", () => {
    const thrown = play(gameWithFricadelle, 1, { ...IDLE, shootAt: { x: 600, y: 500 } }).state;

    const { state } = play(thrown, OUTWARD_TICKS - 1);

    expect(state.shots).toHaveLength(1);
    expect(state.shots[0].position).toEqual({ x: center.x + UPGRADES.fricadelle.reach, y: 500 });
  });

  test("flies at 7 units a tick", () => {
    const { state } = play(gameWithFricadelle, 10, { ...IDLE, shootAt: east });

    expect(state.shots[0].position.x).toBe(center.x + 70);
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

  test("does not burst at the far end of its flight without the special Fricadelle", () => {
    const game = addEnemy(gameWithFricadelle, "onion", { x: center.x + UPGRADES.fricadelle.reach, y: center.y + 60 });

    const { state } = play(throwEast(game), 3 * OUTWARD_TICKS);

    expect(state.enemies[0].health).toBe(ENEMIES.onion.health);
  });
});

describe("the vegetables the Fricadelle goes through", () => {
  const gameWithTwoOnions = addEnemy(addEnemy(gameWithFricadelle, "onion", { x: 650, y: 500 }), "onion", { x: 750, y: 500 });
  // The time of the way out and back.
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
    // The way back is shorter than the way out: the mascot catches the fricadelle as soon as she touches it, before it
    // returns to its starting point.
    const shotsBeforeItIsBack = shotsFiredIn(2 * OUTWARD_TICKS - 6, gameWithFricadelle);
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
  test("flies faster, at 11 units a tick", () => {
    const game = { ...gameWithFricadelle, boostTicks: { ...gameWithFricadelle.boostTicks, samurai: 1000 } };

    const { state } = play(game, 10, { ...IDLE, shootAt: east });

    expect(state.shots[0].position.x).toBe(center.x + 110);
  });
});

describe("the special Fricadelle", () => {
  const gameWithFricadelleSpeciale = gameWithUpgrades(gameWithFricadelle, { fricadelleSpeciale: 1 });
  const farEnd = { x: center.x + UPGRADES.fricadelle.reach, y: center.y };
  // Beside the end of the flight: the fricadelle does not touch it there, its blast does.
  const besideFarEnd = { x: farEnd.x, y: farEnd.y + 60 };
  const beyondTheBurst = { x: farEnd.x, y: farEnd.y + 150 };

  test("bursts at the far end of its flight, which hurts the vegetables around once", () => {
    const game = addEnemy(addEnemy(gameWithFricadelleSpeciale, "onion", besideFarEnd), "onion", beyondTheBurst);

    const { state } = play(throwEast(game), 3 * OUTWARD_TICKS);

    const healths = state.enemies.map((enemy) => enemy.health);
    expect(healths).toEqual([ENEMIES.onion.health - UPGRADES.fricadelleSpeciale.burstDamage, ENEMIES.onion.health]);
  });

  test("flies back slower", () => {
    const atReach = play(throwEast(gameWithFricadelleSpeciale), OUTWARD_TICKS - 1).state;

    const { state } = play(atReach, 10);

    const returnSpeed = UPGRADES.fricadelle.speed * UPGRADES.fricadelleSpeciale.returnSpeedFactor;
    expect(state.shots[0].position.x).toBe(farEnd.x - 10 * returnSpeed);
  });

  test("flies back slower under the samurai sauce too", () => {
    const samurai = { ...gameWithFricadelleSpeciale, boostTicks: { ...gameWithFricadelleSpeciale.boostTicks, samurai: 1000 } };
    const atReach = play(throwEast(samurai), Math.ceil(UPGRADES.fricadelle.reach / UPGRADES.fricadelle.samuraiSpeed) - 1).state;

    const { state } = play(atReach, 10);

    const returnSpeed = UPGRADES.fricadelle.samuraiSpeed * UPGRADES.fricadelleSpeciale.returnSpeedFactor;
    expect(state.shots[0].position.x).toBeCloseTo(farEnd.x - 10 * returnSpeed);
  });
});
