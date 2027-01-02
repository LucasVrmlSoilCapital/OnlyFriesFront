import { BOOSTS, CHILI_DASH, ENEMIES, ONION_LAYERS, WAVES } from "./config";
import { createGame } from "./createGame";
import { distanceBetween } from "./geometry";
import { Enemy, EnemyKind, GameState, Point } from "./state";
import { addEnemy, countInWave, gameWithPlayerAt, play, playWaveAt, distanceWalkedTowardsPlayer } from "./testGames";

test("a garlic has 22 of radius, 6 of life, a speed of 1.2, 10 vitamins by contact and 30 points", () => {
  expect(ENEMIES.garlic).toMatchObject({ radius: 22, health: 6, speed: 1.2, contactDamage: 10, points: 30 });
});

describe("the garlic in the waves", () => {
  test("first comes at the thirteenth wave, one of them", () => {
    expect(countInWave(12, "garlic")).toBe(0);
    expect(countInWave(13, "garlic")).toBe(1);
  });

  test("comes half a garlic more at each later wave", () => {
    expect(countInWave(14, "garlic")).toBe(1);
    expect(countInWave(16, "garlic")).toBe(2);
    expect(countInWave(17, "garlic")).toBe(3);
  });

  test("never replaces the bosses of a wave", () => {
    expect(countInWave(15, "garlic")).toBe(0);
    expect(countInWave(20, "garlic")).toBe(0);
  });
});

describe("the order the vegetables walk in", () => {
  /** The kinds of enemies in place when the wave arrives, without those waiting for a place. */
  const kindsInPlaceAt = (wave: number) => playWaveAt(createGame(1).player.position, wave).state.enemies.map((enemy) => enemy.kind);

  test("the mushroom walks in first from its wave, although the wave does not all fit", () => {
    const { state } = playWaveAt(createGame(1).player.position, 11);

    expect(state.waitingEnemies.length).toBeGreaterThan(0);
    expect(state.enemies[0].kind).toBe("mushroom");
  });

  test("the garlic walks in with the mushroom, ahead of the crowd", () => {
    expect(kindsInPlaceAt(13).slice(0, 4)).toEqual(["mushroom", "mushroom", "garlic", "carrot"]);
  });

  test("a wave without mushroom or garlic walks in in the order its kinds first came", () => {
    const kindsInOrder = Array.from(new Set(kindsInPlaceAt(8)));

    expect(kindsInOrder).toEqual(["carrot", "broccoli", "corn", "tomato", "peapod", "chili", "onion"]);
  });
});

const center = { x: 500, y: 500 };

describe("the garlic that stays behind", () => {
  test("walks towards Bintje while it is farther than 350", () => {
    expect(distanceWalkedTowardsPlayer("garlic", { playerAt: center, distance: 500, ticks: 30 })).toBeCloseTo(30 * ENEMIES.garlic.speed);
  });

  test("holds its place once it is at 350 from her", () => {
    expect(distanceWalkedTowardsPlayer("garlic", { playerAt: center, distance: 360, ticks: 30 })).toBeCloseTo(10);
  });

  test("does not flee when she comes closer", () => {
    expect(distanceWalkedTowardsPlayer("garlic", { playerAt: center, distance: 200, ticks: 30 })).toBe(0);
  });
});

/**
 * The first enemy of the game is the observed vegetable, 300 from the mascot, with garlics at these distances from it.
 */
const gameWithVegetableByGarlics = (kind: EnemyKind, garlicDistances: number[], change: Partial<Enemy> = {}): GameState => {
  const position = { x: center.x + 300, y: center.y };
  const game = addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, kind, position);
  const gameWithChangedVegetable = { ...game, enemies: [{ ...game.enemies[0], ...change }] };

  return garlicDistances.reduce((withGarlics, distance) => addEnemy(withGarlics, "garlic", { x: position.x, y: position.y + distance }), gameWithChangedVegetable);
};

/** The way the first enemy of the game covers in one tick. */
const stepOfFirstEnemy = (game: GameState): number => {
  const positionBefore: Point = game.enemies[0].position;

  const { state } = play(game, 1);

  return distanceBetween(positionBefore, state.enemies[0].position);
};

describe("a vegetable near a garlic", () => {
  const { speed } = ENEMIES.broccoli;

  test("walks 1.4 times faster within 220 of it", () => {
    expect(stepOfFirstEnemy(gameWithVegetableByGarlics("broccoli", [219]))).toBeCloseTo(speed * 1.4);
  });

  test("keeps its own speed farther than 220", () => {
    expect(stepOfFirstEnemy(gameWithVegetableByGarlics("broccoli", [221]))).toBeCloseTo(speed);
  });

  test("is not sped up more by a second garlic", () => {
    expect(stepOfFirstEnemy(gameWithVegetableByGarlics("broccoli", [100, -100]))).toBeCloseTo(speed * 1.4);
  });

  test("is not sped up when it is a garlic too", () => {
    expect(stepOfFirstEnemy(gameWithVegetableByGarlics("garlic", [100], { position: { x: center.x + 400, y: center.y } }))).toBeCloseTo(ENEMIES.garlic.speed);
  });

  test("is not sped up when it is a boss", () => {
    expect(stepOfFirstEnemy(gameWithVegetableByGarlics("sprout", [100]))).toBeCloseTo(ENEMIES.sprout.speed);
  });

  test("gets its own speed back once the garlic is beaten", () => {
    const game = gameWithVegetableByGarlics("broccoli", [100]);
    const [broccoli, garlic] = game.enemies;
    const afterDefeat = play({ ...game, enemies: [broccoli, { ...garlic, health: 0 }] }, 1).state;

    expect(stepOfFirstEnemy(afterDefeat)).toBeCloseTo(speed);
  });

  test("is still slowed by the mayonnaise", () => {
    const game = gameWithVegetableByGarlics("broccoli", [100]);
    const inMayo = { ...game, boostTicks: { mayo: 100, samurai: 0 } };

    expect(stepOfFirstEnemy(inMayo)).toBeCloseTo(speed * 1.4 * BOOSTS.mayo.enemySpeedFactor);
  });

  test("adds the speed of its lost layers before the garlic's", () => {
    const game = gameWithVegetableByGarlics("onion", [100], { health: 1 });

    expect(stepOfFirstEnemy(game)).toBeCloseTo((ENEMIES.onion.speed + 2 * ONION_LAYERS.addedSpeed) * 1.4);
  });

  test("dashes at its own speed", () => {
    const dash = { phase: "dashing" as const, ticksLeft: 10, direction: { x: -1, y: 0 } };

    expect(stepOfFirstEnemy(gameWithVegetableByGarlics("chili", [100], { dash }))).toBeCloseTo(CHILI_DASH.dashSpeed);
  });

  test("never walks faster than 3.9, just under Bintje's speed, at a late wave", () => {
    const game = { ...gameWithVegetableByGarlics("carrot", [100]), waveNumber: 13 };

    expect(stepOfFirstEnemy(game)).toBeCloseTo(3.9);
  });

  test("slows in the mayonnaise from that capped speed", () => {
    const game = { ...gameWithVegetableByGarlics("carrot", [100]), waveNumber: 13, boostTicks: { mayo: 100, samurai: 0 } };

    expect(stepOfFirstEnemy(game)).toBeCloseTo(3.9 * BOOSTS.mayo.enemySpeedFactor);
  });

  test("hurries no more than any other out of Bintje's sight", () => {
    const position = { x: 1900, y: 1900 };
    const game = addEnemy(addEnemy(gameWithPlayerAt(center), "broccoli", position), "garlic", { x: 1900, y: 1800 });

    expect(stepOfFirstEnemy(game)).toBeCloseTo(speed * WAVES.speed.hurryFactor);
  });
});
