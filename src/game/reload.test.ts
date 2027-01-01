import { KETCHUP, PLAYER, TICKS_PER_SECOND } from "./config";
import { createGame } from "./createGame";
import { GameEvent, GameState } from "./state";
import { gameAwaitingOffer, gameWithUpgrades, gameWithPlayerAt, IDLE, play } from "./testGames";

const center = { x: 500, y: 500 };
const shootEast = { ...IDLE, shootAt: { x: 800, y: 500 } };

describe("the ketchup pot", () => {
  test("is full at the start of a game, with 24 shots", () => {
    const game = createGame(1);

    expect(game.player.shotsLeft).toBe(24);
  });

  test("loses one shot at each salvo of a click", () => {
    const game = gameWithPlayerAt(center);

    const { state } = play(game, 1, shootEast);

    expect(state.player.shotsLeft).toBe(23);
  });

  test("loses one shot at each salvo of the automatic shooting", () => {
    const game = gameWithPlayerAt(center);

    const { state } = play(game, 1, { ...shootEast, isAutoShot: true });

    expect(state.player.shotsLeft).toBe(23);
  });

  test("loses one shot at a salvo of three jets", () => {
    const start = gameWithPlayerAt(center);
    const game = { ...start, upgrades: { ...start.upgrades, multiShot: 2 } };

    const { state } = play(game, 1, shootEast);

    expect(state.shots).toHaveLength(3);
    expect(state.player.shotsLeft).toBe(23);
  });
});

const gameWithShotsLeft = (shotsLeft: number): GameState => {
  const game = gameWithPlayerAt(center);

  return { ...game, player: { ...game.player, shotsLeft } };
};

const eventTypesOf = (events: GameEvent[]) => events.map((event) => event.type);

// Une partie au tick qui vide le pot : le rechargement vient de commencer.
const gameWithPotJustEmptied = (): GameState => play(gameWithShotsLeft(1), 1, shootEast).state;

describe("an empty pot", () => {
  test("starts a reload by itself, at the salvo that empties it", () => {
    const { events } = play(gameWithShotsLeft(1), 1, shootEast);

    expect(eventTypesOf(events)).toEqual(["shotFired", "reloadStarted"]);
  });

  test("lets no ketchup out during the second of the reload", () => {
    const { events } = play(gameWithPotJustEmptied(), TICKS_PER_SECOND - 1, shootEast);

    expect(events).toEqual([]);
  });

  test("is full again after one second", () => {
    const { state, events } = play(gameWithPotJustEmptied(), TICKS_PER_SECOND);

    expect(state.player.shotsLeft).toBe(KETCHUP.potSize);
    expect(state.player.reloadTicksLeft).toBe(0);
    expect(eventTypesOf(events)).toEqual(["reloadEnded"]);
  });

  test("shoots again once it is full", () => {
    const reloaded = play(gameWithPotJustEmptied(), TICKS_PER_SECOND, shootEast).state;

    const { events } = play(reloaded, 1, shootEast);

    expect(eventTypesOf(events)).toEqual(["shotFired"]);
  });

  test("tells how many ticks of the reload are left", () => {
    const { state } = play(gameWithPotJustEmptied(), 15);

    expect(state.player.reloadTicksLeft).toBe(TICKS_PER_SECOND - 15);
  });

  test("leaves the mascot free to walk, to sprint and to throw burgers during the reload", () => {
    const input = { ...IDLE, move: { x: 1 as const, y: 0 as const }, isSprintKeyHeld: true, throwAt: { x: 800, y: 500 } };

    const { state, events } = play(gameWithPotJustEmptied(), 1, input);

    expect(state.player.position.x).toBeGreaterThan(center.x + PLAYER.speed);
    expect(eventTypesOf(events)).toEqual(["burgerThrown"]);
  });
});

const pressReload = { ...IDLE, isReloadKeyPressed: true };

describe("the reload key", () => {
  test("starts a reload when the pot is not full", () => {
    const { state, events } = play(gameWithShotsLeft(23), 1, pressReload);

    expect(state.player.reloadTicksLeft).toBe(TICKS_PER_SECOND);
    expect(eventTypesOf(events)).toEqual(["reloadStarted"]);
  });

  test("does nothing with a full pot", () => {
    const { state, events } = play(gameWithPlayerAt(center), 1, pressReload);

    expect(state.player.reloadTicksLeft).toBe(0);
    expect(events).toEqual([]);
  });

  test("does not start the running reload over", () => {
    const { state, events } = play(gameWithPotJustEmptied(), 1, pressReload);

    expect(state.player.reloadTicksLeft).toBe(TICKS_PER_SECOND - 1);
    expect(events).toEqual([]);
  });
});

describe("a reload once started", () => {
  test("waits while the game waits for the choice of an upgrade, then ends", () => {
    const waiting = gameAwaitingOffer(gameWithPotJustEmptied(), ["sprint"]);

    const stopped = play(waiting, 2 * TICKS_PER_SECOND).state;
    const resumed = play(stopped, 1, { ...IDLE, chosenUpgrade: "sprint" }).state;
    const { state } = play(resumed, TICKS_PER_SECOND);

    expect(stopped.player.reloadTicksLeft).toBe(TICKS_PER_SECOND);
    expect(state.player.shotsLeft).toBe(KETCHUP.potSize);
  });

  test("takes one second and fills the pot to 24 shots, even under the samurai sauce and with the triple shot", () => {
    const start = gameWithShotsLeft(1);
    const gameWithSamuraiAndTripleShot = { ...start, boostTicks: { ...start.boostTicks, samurai: 1000 }, upgrades: { ...start.upgrades, multiShot: 2 } };
    const gameWithPotEmptied = play(gameWithSamuraiAndTripleShot, 1, shootEast).state;

    const justBefore = play(gameWithPotEmptied, TICKS_PER_SECOND - 1, shootEast).state;
    const { state } = play(justBefore, 1);

    expect(justBefore.player.reloadTicksLeft).toBe(1);
    expect(state.player.shotsLeft).toBe(24);
  });
});

describe("the big pot", () => {
  test("holds 36 shots after a reload that lasts one second and a half", () => {
    const game = gameWithUpgrades(gameWithShotsLeft(1), { bigPot: 1 });
    const gameWithPotEmptied = play(game, 1, shootEast).state;

    const justBefore = play(gameWithPotEmptied, 1.5 * TICKS_PER_SECOND - 1).state;
    const { state } = play(justBefore, 1);

    expect(justBefore.player.reloadTicksLeft).toBe(1);
    expect(state.player.shotsLeft).toBe(36);
  });

  test("can be reloaded by hand with the 24 shots of an ordinary pot in it", () => {
    const game = gameWithUpgrades(gameWithShotsLeft(24), { bigPot: 1 });

    const { state } = play(game, 1, pressReload);

    expect(state.player.reloadTicksLeft).toBe(1.5 * TICKS_PER_SECOND);
  });
});

describe("the salt", () => {
  test("leaves 16 shots in the pot after a reload", () => {
    const game = gameWithUpgrades(gameWithShotsLeft(1), { salt: 1 });
    const gameWithPotEmptied = play(game, 1, shootEast).state;

    const { state } = play(gameWithPotEmptied, TICKS_PER_SECOND);

    expect(state.player.shotsLeft).toBe(16);
  });

  test("leaves 24 shots in the big pot after a reload", () => {
    const game = gameWithUpgrades(gameWithShotsLeft(1), { bigPot: 1, salt: 1 });
    const gameWithPotEmptied = play(game, 1, shootEast).state;

    const { state } = play(gameWithPotEmptied, 1.5 * TICKS_PER_SECOND);

    expect(state.player.shotsLeft).toBe(24);
  });

  test("pours out the shots the smaller pot cannot hold, when the card is taken", () => {
    const gameAwaitingSalt = gameAwaitingOffer(gameWithPlayerAt(center), ["salt"]);

    const { state } = play(gameAwaitingSalt, 1, { ...IDLE, chosenUpgrade: "salt" });

    expect(state.player.shotsLeft).toBe(16);
  });

  test("keeps the shots of a pot that holds fewer than the smaller pot, when the card is taken", () => {
    const gameAwaitingSalt = gameAwaitingOffer(gameWithShotsLeft(5), ["salt"]);

    const { state } = play(gameAwaitingSalt, 1, { ...IDLE, chosenUpgrade: "salt" });

    expect(state.player.shotsLeft).toBe(5);
  });
});
