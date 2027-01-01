import { BURGER, ENEMIES, KETCHUP, PLAYER, TICKS_PER_SECOND, UPGRADES, VITAMINS, WAVES } from "./config";
import { GameState } from "./state";
import { addEnemy, gameAwaitingOffer, gameWithUpgrades, gameWithPlayerAt, gameWithWeapon, IDLE, movePlayerTo, play } from "./testGames";
import { isAwaitingUpgrade, isWeapon } from "./upgrades";

const center = { x: 500, y: 500 };
const east = { x: 800, y: 500 };

// Le boss à un tir de sa fin, et une carotte loin qui retient la vague suivante.
const bossAboutToFall = (): GameState => {
  const start = gameWithPlayerAt(center);
  const player = { ...start.player, protectedTicks: 100_000 };
  const game = addEnemy(addEnemy({ ...start, player, waveNumber: 10 }, "sprout", east), "carrot", { x: 1900, y: 1900 });
  const [boss, carrot] = game.enemies;

  return { ...game, enemies: [{ ...boss, health: KETCHUP.damage, hasCalledGuard: true, jump: null }, carrot] };
};

const beatTheBoss = () => play(bossAboutToFall(), 30, { ...IDLE, shootAt: east }).state;

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const offerAfterBoss = (game: GameState, seed: number) => play({ ...game, randomState: seed }, 30, { ...IDLE, shootAt: east }).state.upgradeOffer;

describe("after a boss is beaten", () => {
  test("the game goes on for a moment, then waits for the player to pick an upgrade", () => {
    const justFallen = beatTheBoss();

    const waiting = play(justFallen, UPGRADES.offerDelayTicks).state;
    const later = play(waiting, 10 * TICKS_PER_SECOND).state;

    expect(justFallen.upgradeOfferTicks).toBeGreaterThan(0);
    expect(waiting.upgradeOfferTicks).toBe(0);
    expect(later).toEqual(waiting);
  });

  test("the offer holds three different cards of the pool", () => {
    const { upgradeOffer } = beatTheBoss();

    expect(upgradeOffer).toHaveLength(3);
    expect(new Set(upgradeOffer).size).toBe(3);
  });

  test("the offer holds fewer than three cards when fewer remain", () => {
    const game = gameWithUpgrades(bossAboutToFall(), { multiShot: 2, blast: 2, sprint: 2, salt: 1, doubleSauce: 1, pickle: 1, piliPili: 1, picAFrites: 1, fricadelle: 0, forkPush: 1 });

    const { state } = play(game, 30, { ...IDLE, shootAt: east });

    expect([...state.upgradeOffer].sort()).toEqual(["bigPot", "tartare"]);
  });

  const offerWithSeed = (seed: number) => play({ ...bossAboutToFall(), randomState: seed }, 30, { ...IDLE, shootAt: east }).state.upgradeOffer;

  test("the same seed and the same inputs give the same offers", () => {
    const offers = SEEDS.map(offerWithSeed);
    const offersReplayed = SEEDS.map(offerWithSeed);

    expect(offersReplayed).toEqual(offers);
  });

  test("the cards offered and their order depend on the seed", () => {
    const offers = SEEDS.map(offerWithSeed);

    const cardSets = new Set(offers.map((offer) => [...offer].sort().join()));
    const firstCards = new Set(offers.map(([firstCard]) => firstCard));
    expect(cardSets.size).toBeGreaterThan(1);
    expect(firstCards.size).toBeGreaterThan(1);
  });

  test("the offer holds only the cards the player can still take", () => {
    const game = gameWithUpgrades(bossAboutToFall(), { sprint: 2, salt: 1, doubleSauce: 1, pickle: 1, tartare: 1, piliPili: 1, picAFrites: 1, fricadelle: 0, forkPush: 1 });

    const { state } = play(game, 30, { ...IDLE, shootAt: east });

    expect([...state.upgradeOffer].sort()).toEqual(["bigPot", "blast", "multiShot"]);
  });

  test("the offer leaves out the big pot once the mascot has it, because it has only one level", () => {
    const game = gameWithUpgrades(bossAboutToFall(), { bigPot: 1, salt: 1, doubleSauce: 1, pickle: 1, tartare: 1, piliPili: 1, picAFrites: 1, fricadelle: 0, forkPush: 1 });

    const { state } = play(game, 30, { ...IDLE, shootAt: east });

    expect([...state.upgradeOffer].sort()).toEqual(["blast", "multiShot", "sprint"]);
  });

  test("the picked upgrade is kept and the game goes on", () => {
    const waiting = gameAwaitingOffer(play(beatTheBoss(), UPGRADES.offerDelayTicks).state, ["sprint"]);

    const picked = play(waiting, 1, { ...IDLE, chosenUpgrade: "sprint" }).state;
    const { state } = play(picked, 1);

    expect(picked.upgrades).toEqual({ multiShot: 0, blast: 0, sprint: 1, bigPot: 0, salt: 0, doubleSauce: 0, pickle: 0, tartare: 0, piliPili: 0, picAFrites: 0, fricadelle: 0, fricadelleSpeciale: 0, forkPush: 0 });
    expect(state.tick).toBe(waiting.tick + 1);
    expect(state.upgradeOfferTicks).toBeNull();
  });

  test("a card outside the offer is refused and the game keeps waiting", () => {
    const waiting = gameAwaitingOffer(gameWithPlayerAt(center), ["multiShot", "blast"]);

    const { state } = play(waiting, 1, { ...IDLE, chosenUpgrade: "sprint" });

    expect(state).toEqual(waiting);
  });

  test("a mascot that falls just as the choice is due gets no choice", () => {
    const game = { ...gameWithPlayerAt(center), upgradeOfferTicks: 1 };
    const player = { ...game.player, vitamins: VITAMINS.full - 1 };
    const attacked = addEnemy({ ...game, player }, "carrot", center);

    const { state } = play(attacked, 1);

    expect(state.isOver).toBe(true);
    expect(isAwaitingUpgrade(state)).toBe(false);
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

    expect(state.upgrades).toEqual({ multiShot: 0, blast: 0, sprint: 0, bigPot: 0, salt: 0, doubleSauce: 0, pickle: 0, tartare: 0, piliPili: 0, picAFrites: 0, fricadelle: 0, fricadelleSpeciale: 0, forkPush: 0 });
  });
});

describe("the weapon cards", () => {
  const firstBossAboutToFall = (): GameState => ({ ...bossAboutToFall(), waveNumber: WAVES.boss.everyWaves });
  const laterBossAboutToFall = (): GameState => ({ ...bossAboutToFall(), waveNumber: 2 * WAVES.boss.everyWaves });

  test("the offer after the first boss always holds one weapon card among its three", () => {
    const offers = SEEDS.map((seed) => offerAfterBoss(firstBossAboutToFall(), seed));

    expect(offers.map((offer) => offer.length)).toEqual(SEEDS.map(() => 3));
    expect(offers.map((offer) => offer.filter(isWeapon).length)).toEqual(SEEDS.map(() => 1));
  });

  test("the weapon card of the first offer is not always at the same place", () => {
    const places = SEEDS.map((seed) => offerAfterBoss(firstBossAboutToFall(), seed).findIndex(isWeapon));

    expect(new Set(places).size).toBeGreaterThan(1);
  });

  test("a player who took no weapon may be offered one again after a later boss, without being sure of it", () => {
    const game = gameWithUpgrades(laterBossAboutToFall(), { sprint: 1 });

    const offersWithWeapon = SEEDS.map((seed) => offerAfterBoss(game, seed).some(isWeapon));

    expect(offersWithWeapon).toContain(true);
    expect(offersWithWeapon).toContain(false);
  });

  test("both weapons are offered after the first boss, one game or another", () => {
    const offers = SEEDS.map((seed) => offerAfterBoss(firstBossAboutToFall(), seed));

    const offeredWeapons = new Set(offers.flat().filter(isWeapon));

    expect([...offeredWeapons].sort()).toEqual(["fricadelle", "picAFrites"]);
  });

  test("no other weapon is drawn once the Pic à frites is held", () => {
    const game = gameWithWeapon(laterBossAboutToFall(), "picAFrites");

    const offers = SEEDS.map((seed) => offerAfterBoss(game, seed));

    expect(offers.flat().filter(isWeapon)).toEqual([]);
  });

  test("no other weapon is drawn once the Fricadelle is held", () => {
    const game = gameWithWeapon(laterBossAboutToFall(), "fricadelle");

    const offers = SEEDS.map((seed) => offerAfterBoss(game, seed));

    expect(offers.flat().filter(isWeapon)).toEqual([]);
  });

  test("the cards that act on the pot are never drawn while the Fricadelle is held", () => {
    const game = gameWithWeapon(laterBossAboutToFall(), "fricadelle");

    const offers = SEEDS.map((seed) => offerAfterBoss(game, seed));

    const drawnPotCards = offers.flat().filter((kind) => kind === "bigPot" || kind === "salt" || kind === "multiShot");
    expect(drawnPotCards).toEqual([]);
  });
});

describe("the card of a weapon's own upgrade", () => {
  const offeredCards = (game: GameState) => SEEDS.flatMap((seed) => offerAfterBoss(game, seed));

  test("the Fricadelle spéciale is drawn while she holds the Fricadelle", () => {
    const cards = offeredCards(gameWithWeapon(bossAboutToFall(), "fricadelle"));

    expect(cards).toContain("fricadelleSpeciale");
  });

  test("the Fricadelle spéciale is never drawn while she holds the ketchup or the Pic à frites", () => {
    const cardsWithKetchup = offeredCards(bossAboutToFall());
    const cardsWithPicAFrites = offeredCards(gameWithWeapon(bossAboutToFall(), "picAFrites"));

    expect([...cardsWithKetchup, ...cardsWithPicAFrites]).not.toContain("fricadelleSpeciale");
  });

  test("the Fricadelle spéciale is not drawn again once she has it", () => {
    const game = gameWithUpgrades(bossAboutToFall(), { fricadelle: 1, fricadelleSpeciale: 1 });

    const cards = offeredCards(game);

    expect(cards).not.toContain("fricadelleSpeciale");
  });

  test("the Coup de fourchette is drawn while she holds the Pic à frites", () => {
    const cards = offeredCards(gameWithWeapon(bossAboutToFall(), "picAFrites"));

    expect(cards).toContain("forkPush");
  });

  test("the Coup de fourchette is never drawn while she holds the ketchup or the Fricadelle", () => {
    const cardsWithKetchup = offeredCards(bossAboutToFall());
    const cardsWithFricadelle = offeredCards(gameWithWeapon(bossAboutToFall(), "fricadelle"));

    expect([...cardsWithKetchup, ...cardsWithFricadelle]).not.toContain("forkPush");
  });
});

describe("the double shot", () => {
  const shoot = { ...IDLE, shootAt: east };

  test("sends two ketchup shots side by side", () => {
    const { state } = play(gameWithUpgrades(gameWithPlayerAt(center), { multiShot: 1 }), 1, shoot);

    const [first, second] = state.shots;
    expect(state.shots).toHaveLength(2);
    expect(first.velocity).toEqual(second.velocity);
    expect(second.position.y - first.position.y).toBeCloseTo(UPGRADES.multiShot.spacing);
    expect((first.position.y + second.position.y) / 2).toBeCloseTo(center.y);
  });

  test("waits longer between two shots", () => {
    const { events } = play(gameWithUpgrades(gameWithPlayerAt(center), { multiShot: 1 }), 3 * KETCHUP.cooldownTicks, shoot);

    expect(events.filter((event) => event.type === "shotFired")).toHaveLength(2);
  });

  test("sends three ketchup shots once picked twice", () => {
    const { state } = play(gameWithUpgrades(gameWithPlayerAt(center), { multiShot: 2 }), 1, shoot);

    expect(state.shots).toHaveLength(3);
    expect(new Set(state.shots.map((shot) => shot.id)).size).toBe(3);
  });
});

describe("the bigger burger blast", () => {
  // À 180 du point de chute : hors du souffle de départ (120 et le rayon du brocoli), dans celui d'un cran.
  const beside = { x: east.x, y: east.y + 180 };

  const throwAtEast = (game: GameState) => {
    const thrown = play(addEnemy(game, "broccoli", beside), 1, { ...IDLE, throwAt: east }).state;
    const stillEnemies = { ...thrown, enemies: [{ ...thrown.enemies[0], position: beside }] };

    return play({ ...stillEnemies, thrownBurgers: [{ ...thrown.thrownBurgers[0], ticksLeft: 1 }] }, 1);
  };

  test("reaches an enemy that a blast without the upgrade misses", () => {
    const without = throwAtEast(gameWithPlayerAt(center));
    const withUpgrade = throwAtEast(gameWithUpgrades(gameWithPlayerAt(center), { blast: 1 }));

    expect(without.state.enemies[0].health).toBe(ENEMIES.broccoli.health);
    expect(withUpgrade.state.enemies[0].health).toBe(ENEMIES.broccoli.health - BURGER.damage);
    expect(withUpgrade.events).toContainEqual({
      type: "explosion",
      position: east,
      radius: BURGER.blastRadius + UPGRADES.blast.addedRadius,
    });
  });

  test("comes with two more burgers", () => {
    const waiting = gameAwaitingOffer(gameWithPlayerAt(center), ["blast"]);

    const { state } = play(waiting, 1, { ...IDLE, chosenUpgrade: "blast" });

    expect(state.player.burgerCount).toBe(PLAYER.startingBurgers + 2);
  });
});

describe("the longer sprint", () => {
  const sprinting = { ...IDLE, move: { x: 1 as const, y: 0 as const }, isSprintKeyHeld: true };

  // Les ticks de course d'une jauge pleine : la mascotte revient à sa place à chaque tick, loin des bords.
  const runningTicks = (level: number) => {
    let game = gameWithUpgrades(gameWithPlayerAt(center), { sprint: level });
    let ticks = 0;

    for (let tick = 0; tick < 10 * TICKS_PER_SECOND; tick++) {
      const { state } = play(movePlayerTo(game, center), 1, sprinting);
      if (state.player.position.x - center.x > PLAYER.speed) {
        ticks++;
      }
      game = state;
    }

    return ticks;
  };

  test("holds three seconds of running", () => {
    expect(runningTicks(1)).toBe(3 * TICKS_PER_SECOND);
  });

  test("holds four seconds once picked twice", () => {
    expect(runningTicks(2)).toBe(4 * TICKS_PER_SECOND);
  });
});

describe("the highest level of an upgrade", () => {
  test("an upgrade picked twice cannot be picked again", () => {
    const game = gameWithUpgrades(bossAboutToFall(), { sprint: 2 });
    const gameWithBossBeaten = play(game, 30, { ...IDLE, shootAt: east }).state;
    const waiting = play(gameWithBossBeaten, UPGRADES.offerDelayTicks).state;

    const { state } = play(waiting, 1, { ...IDLE, chosenUpgrade: "sprint" });

    expect(state).toEqual(waiting);
  });

  test("no choice is offered once every upgrade is at its highest level", () => {
    const game = gameWithUpgrades(bossAboutToFall(), { multiShot: 2, blast: 2, sprint: 2, bigPot: 1, salt: 1, doubleSauce: 1, pickle: 1, tartare: 1, piliPili: 1, picAFrites: 1, fricadelle: 0, forkPush: 1 });

    const { state } = play(game, 30, { ...IDLE, shootAt: east });

    expect(state.cholesterolScore).toBe(ENEMIES.sprout.points);
    expect(state.upgradeOfferTicks).toBeNull();
  });
});
