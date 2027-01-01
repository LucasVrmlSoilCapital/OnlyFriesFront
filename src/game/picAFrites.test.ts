import { ENEMIES, KETCHUP, MAP, UPGRADES } from "./config";
import { addEnemy, gameWithPlayerAt, gameWithUpgrades, gameWithWeapon, IDLE, play } from "./testGames";
import { GameState } from "./state";

const center = { x: 500, y: 500 };
const east = { x: 800, y: 500 };
const gameWithPicAFrites = gameWithWeapon(gameWithPlayerAt(center), "picAFrites");

const withLineOfBroccolis = (game: GameState): GameState =>
  addEnemy(addEnemy(addEnemy(game, "broccoli", { x: 600, y: 500 }), "broccoli", { x: 690, y: 500 }), "broccoli", { x: 780, y: 500 });

// Un seul tir vers l'est, puis le temps qu'il traverse la file.
const healthsAfterOneShot = (game: GameState): number[] => {
  const fired = play(game, 1, { ...IDLE, shootAt: east });
  const { state } = play(fired.state, 40);

  return state.enemies.map((enemy) => enemy.health);
};

describe("the Pic à frites", () => {
  test("goes through every vegetable in its line and hurts each once", () => {
    const healths = healthsAfterOneShot(withLineOfBroccolis(gameWithPicAFrites));

    const hurtOnce = ENEMIES.broccoli.health - KETCHUP.damage;
    expect(healths).toEqual([hurtOnce, hurtOnce, hurtOnce]);
  });

  test("a squirt of ketchup stops at the first vegetable of the line", () => {
    const healths = healthsAfterOneShot(withLineOfBroccolis(gameWithPlayerAt(center)));

    const full = ENEMIES.broccoli.health;
    expect(healths).toEqual([full - KETCHUP.damage, full, full]);
  });

  test("with the salt, hurts each vegetable of the line as much as a salted squirt of ketchup", () => {
    const healths = healthsAfterOneShot(withLineOfBroccolis(gameWithUpgrades(gameWithPicAFrites, { salt: 1 })));

    const hurtOnce = ENEMIES.broccoli.health - UPGRADES.salt.shotDamage;
    expect(healths).toEqual([hurtOnce, hurtOnce, hurtOnce]);
  });

  test("with the double shot, fires two forks side by side that each go through the line", () => {
    const healths = healthsAfterOneShot(withLineOfBroccolis(gameWithUpgrades(gameWithPicAFrites, { multiShot: 1 })));

    const hurtByBoth = ENEMIES.broccoli.health - 2 * KETCHUP.damage;
    expect(healths).toEqual([hurtByBoth, hurtByBoth, hurtByBoth]);
  });

  test("with the big pot, each shot fired takes one from the pot", () => {
    const start = gameWithUpgrades(gameWithPicAFrites, { bigPot: 1 });
    const game = { ...start, player: { ...start.player, shotsLeft: UPGRADES.bigPot.potSize } };

    const { state } = play(game, 1, { ...IDLE, shootAt: east });

    expect(state.player.shotsLeft).toBe(UPGRADES.bigPot.potSize - 1);
  });

  test("with the double shot, fires less often than without it", () => {
    const game = gameWithUpgrades(gameWithPicAFrites, { multiShot: 1 });

    const { events } = play(game, 6 * KETCHUP.cooldownTicks, { ...IDLE, shootAt: east });

    expect(events.filter((event) => event.type === "shotFired")).toHaveLength(2);
  });

  test("with the big pot, the empty pot takes longer to reload and fills to the bigger size", () => {
    const start = gameWithUpgrades(gameWithPicAFrites, { bigPot: 1 });
    const game = { ...start, player: { ...start.player, shotsLeft: 1 } };

    const emptied = play(game, 1, { ...IDLE, shootAt: east }).state;
    const { state } = play(emptied, UPGRADES.bigPot.reloadTicks);

    expect(emptied.player.reloadTicksLeft).toBe(UPGRADES.bigPot.reloadTicks);
    expect(state.player.shotsLeft).toBe(UPGRADES.bigPot.potSize);
  });

  test("reloads the empty pot like the ketchup", () => {
    const game = { ...gameWithPicAFrites, player: { ...gameWithPicAFrites.player, shotsLeft: 1 } };

    const { state, events } = play(game, 1, { ...IDLE, shootAt: east });

    expect(state.player.reloadTicksLeft).toBe(KETCHUP.reloadTicks);
    expect(events).toContainEqual({ type: "reloadStarted" });
  });
});

describe("the Coup de fourchette", () => {
  const gameWithForkPush = gameWithUpgrades(gameWithPicAFrites, { forkPush: 1 });
  // Des oignons, qui ne tirent pas, assez loin les uns des autres pour ne pas se bousculer.
  const withLineOfOnions = (game: GameState): GameState =>
    addEnemy(addEnemy(addEnemy(game, "onion", { x: 600, y: 500 }), "onion", { x: 750, y: 500 }), "onion", { x: 900, y: 500 });
  // La position x de chaque légume, une fois que la fourchette d'un seul tir a traversé la file.
  const placesAfterOneShot = (game: GameState): number[] => {
    const fired = play(game, 1, { ...IDLE, shootAt: east });
    const { state } = play(fired.state, 40);

    return state.enemies.map((enemy) => enemy.position.x);
  };

  test("pushes back each vegetable the fork goes through", () => {
    const placesWithoutPush = placesAfterOneShot(withLineOfOnions(gameWithPicAFrites));
    const placesWithPush = placesAfterOneShot(withLineOfOnions(gameWithForkPush));

    const pushes = placesWithPush.map((place, index) => place - placesWithoutPush[index]);
    const { distance } = UPGRADES.forkPush;
    expect(pushes).toEqual([expect.closeTo(distance), expect.closeTo(distance), expect.closeTo(distance)]);
  });

  test("does not push back a boss", () => {
    const placesWithoutPush = placesAfterOneShot(addEnemy(gameWithPicAFrites, "sprout", { x: 700, y: 500 }));
    const placesWithPush = placesAfterOneShot(addEnemy(gameWithForkPush, "sprout", { x: 700, y: 500 }));

    expect(placesWithPush).toEqual(placesWithoutPush);
  });

  test("never pushes a vegetable off the map", () => {
    const eastEdge = MAP.width - ENEMIES.onion.radius;
    const start = gameWithUpgrades(gameWithWeapon(gameWithPlayerAt({ x: MAP.width - 300, y: 500 }), "picAFrites"), { forkPush: 1 });
    const game = addEnemy(start, "onion", { x: eastEdge, y: 500 });

    let { state } = play(game, 1, { ...IDLE, shootAt: { x: MAP.width, y: 500 } });
    const places: number[] = [];

    // Tick par tick : un légume qui marche est remis dans la carte au tick suivant, ce qui cacherait la sortie.
    for (let tick = 0; tick < 30; tick++) {
      state = play(state, 1).state;
      places.push(state.enemies[0].position.x);
    }

    expect(state.enemies[0].health).toBe(ENEMIES.onion.health - KETCHUP.damage);
    expect(Math.max(...places)).toBeLessThanOrEqual(eastEdge);
  });

  test("fires less often than the Pic à frites alone", () => {
    const shotsFired = (game: GameState) =>
      play(game, 30 * KETCHUP.cooldownTicks, { ...IDLE, shootAt: east }).events.filter((event) => event.type === "shotFired").length;

    const shotsWithPush = shotsFired(gameWithForkPush);

    expect(shotsWithPush).toBeLessThan(shotsFired(gameWithPicAFrites));
  });
});
