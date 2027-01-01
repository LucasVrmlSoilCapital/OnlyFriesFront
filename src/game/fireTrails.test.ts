import { CHILI_DASH, CORN_KERNEL, ENDIVE_CHARGE, ENEMIES, FIRE_TRAIL, PLAYER, TICKS_PER_SECOND, UPGRADES } from "./config";
import { EnemyKind, GameState, Point, StepResult } from "./state";
import { addEnemy, gameWithPlayerAt, gameWithUpgrades, IDLE, movePlayerTo, play } from "./testGames";

const center = { x: 500, y: 500 };
const inRange = { x: 500 + CHILI_DASH.range - 20, y: 500 };
const east = { x: 800, y: 500 };
const { windupTicks, dashTicks, dashSpeed } = CHILI_DASH;
const twoSeconds = 2 * TICKS_PER_SECOND;

/** Un piment à l'est de la mascotte, qui prend son élan au tick suivant, sans vague à venir avant longtemps. */
const chiliFacingMascot = (): GameState =>
  addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "chili", inRange);

/** La partie à la fin de la charge d'un piment qui a manqué la mascotte, écartée au sud. */
const gameAfterMissedDash = (): GameState => {
  const windingUp = play(chiliFacingMascot(), windupTicks).state;
  const steppedAside = movePlayerTo(windingUp, { x: center.x, y: 900 });

  return play(steppedAside, dashTicks).state;
};

describe("the chili's trail of fire", () => {
  test("is laid along the whole way the chili dashed", () => {
    const state = gameAfterMissedDash();

    const flameXs = state.trailFlames.map((flame) => flame.position.x);
    const gapsBetweenFlames = flameXs.slice(1).map((x, index) => flameXs[index] - x);
    expect(flameXs[0]).toBeCloseTo(inRange.x - dashSpeed);
    expect(flameXs[flameXs.length - 1]).toBeCloseTo(inRange.x - dashTicks * dashSpeed);
    expect(Math.max(...gapsBetweenFlames)).toBeLessThanOrEqual(2 * FIRE_TRAIL.radius);
    expect(state.trailFlames.map((flame) => flame.position.y)).toEqual(flameXs.map(() => center.y));
  });

  test("is announced once, when the dash starts", () => {
    const windingUp = play(chiliFacingMascot(), windupTicks).state;

    const { events } = play(windingUp, dashTicks);

    expect(events.filter((event) => event.type === "fireTrailLit")).toEqual([
      { type: "fireTrailLit", position: { x: inRange.x - dashSpeed, y: center.y } },
    ]);
  });

  test("keeps each flame 2 s", () => {
    const dashed = gameAfterMissedDash();
    const [first, second] = dashed.trailFlames;
    // Le premier feu a été posé au premier tick de la charge.
    const firstStillBurning = play(dashed, twoSeconds - dashTicks).state;

    const { state } = play(firstStillBurning, 1);

    expect(firstStillBurning.trailFlames[0].id).toBe(first.id);
    expect(state.trailFlames[0].id).toBe(second.id);
  });

  test("is gone 2 s after the end of the dash", () => {
    const { state } = play(gameAfterMissedDash(), twoSeconds);

    expect(state.trailFlames).toEqual([]);
  });

  test("is not left by the Baron's charge", () => {
    const facingBaron = addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "endive", inRange);

    const { state } = play(facingBaron, ENDIVE_CHARGE.windupTicks + ENDIVE_CHARGE.dashTicks);

    expect(state.enemies[0].dash?.phase).toBe("dashing");
    expect(state.trailFlames).toEqual([]);
  });
});

/** La mascotte au centre, sur un feu neuf à chacun de ces endroits. */
const gameWithFlamesAt = (positions: Point[]): GameState => {
  const trailFlames = positions.map((position, index) => ({ id: 100 + index, position, ticksLeft: twoSeconds }));

  return { ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000, trailFlames };
};

describe("Bintje in a trail of fire", () => {
  test("gains 10 vitamins each second", () => {
    const { state } = play(gameWithFlamesAt([center]), TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(10);
  });

  test("is not hurt beside a flame", () => {
    const beside = { x: center.x + FIRE_TRAIL.radius + PLAYER.radius + 1, y: center.y };

    const { state } = play(gameWithFlamesAt([beside]), TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(0);
  });

  test("gains no more vitamins on several flames than on one", () => {
    const { state } = play(gameWithFlamesAt([center, center, center]), TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(10);
  });

  test("is hurt while protected after a hit", () => {
    const game = gameWithFlamesAt([center]);
    const protectedGame = { ...game, player: { ...game.player, protectedTicks: PLAYER.protectionTicks } };

    const { state } = play(protectedGame, TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(10);
  });

  test("gets no protection from the fire", () => {
    const { state } = play(gameWithFlamesAt([center]), TICKS_PER_SECOND);

    expect(state.player.protectedTicks).toBe(0);
  });
});

test("a trail changes nothing for the vegetables, their shots, Bintje's shots or her burgers", () => {
  const kernel = { id: 90, kind: "kernel" as const, position: { x: 900, y: 500 }, velocity: { x: -CORN_KERNEL.speed, y: 0 } };
  const gameWithChili = addEnemy(gameWithFlamesAt([]), "chili", { x: 900, y: 500 });
  // Assez de vie pour rester là jusqu'à la fin du test.
  const withoutFlame = { ...gameWithChili, enemies: [{ ...gameWithChili.enemies[0], health: 1000 }], enemyShots: [kernel] };
  const withFlames = { ...withoutFlame, trailFlames: gameWithFlamesAt([center, { x: 700, y: 500 }, { x: 900, y: 500 }]).trailFlames };
  const input = { ...IDLE, shootAt: { x: 700, y: 500 }, throwAt: { x: 700, y: 500 } };

  const playedWithoutFlame = play(withoutFlame, TICKS_PER_SECOND, input);
  const playedWithFlames = play(withFlames, TICKS_PER_SECOND, input);

  // Les deux parties se comparent sans ce que la traînée change : les feux et les vitamines de la mascotte.
  const stateWithoutFlamesAndVitamins = ({ state }: StepResult) => ({ ...state, trailFlames: [], player: { ...state.player, vitamins: 0 } });
  expect(stateWithoutFlamesAndVitamins(playedWithFlames)).toEqual(stateWithoutFlamesAndVitamins(playedWithoutFlame));
  expect(playedWithFlames.events).toEqual(playedWithoutFlame.events);
});

const sprintingEast = { ...IDLE, move: { x: 1 as const, y: 0 as const }, isSprintKeyHeld: true };

/** La mascotte au centre avec le pili-pili, sans vague à venir avant longtemps. */
const gameWithPiliPili = (): GameState => gameWithUpgrades({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, { piliPili: 1 });

describe("the trail of fire of the pili-pili", () => {
  test("is laid along the way Bintje sprinted", () => {
    const { state } = play(gameWithPiliPili(), TICKS_PER_SECOND, sprintingEast);

    const flameXs = state.piliPiliFlames.map((flame) => flame.position.x);
    const gapsBetweenFlames = flameXs.slice(1).map((x, index) => x - flameXs[index]);
    expect(flameXs[0]).toBeLessThan(center.x + 2 * UPGRADES.piliPili.radius);
    expect(flameXs[flameXs.length - 1]).toBeGreaterThan(state.player.position.x - 2 * UPGRADES.piliPili.radius);
    expect(Math.max(...gapsBetweenFlames)).toBeLessThanOrEqual(2 * UPGRADES.piliPili.radius);
    expect(state.piliPiliFlames.map((flame) => flame.position.y)).toEqual(flameXs.map(() => center.y));
  });

  test("is not laid while she walks", () => {
    const walkingEast = { ...sprintingEast, isSprintKeyHeld: false };

    const { state } = play(gameWithPiliPili(), TICKS_PER_SECOND, walkingEast);

    expect(state.piliPiliFlames).toEqual([]);
  });

  test("is not laid without the upgrade", () => {
    const withoutPiliPili = gameWithUpgrades(gameWithPiliPili(), { piliPili: 0 });

    const { state } = play(withoutPiliPili, TICKS_PER_SECOND, sprintingEast);

    expect(state.piliPiliFlames).toEqual([]);
  });

  test("keeps each flame 1.5 s", () => {
    const flame = { id: 100, position: east, ticksLeft: UPGRADES.piliPili.burnTicks };
    const game = { ...gameWithPiliPili(), piliPiliFlames: [flame] };

    const stillBurning = play(game, 1.5 * TICKS_PER_SECOND - 1).state;
    const { state } = play(stillBurning, 1);

    expect(stillBurning.piliPiliFlames).toHaveLength(1);
    expect(state.piliPiliFlames).toEqual([]);
  });
});

/** La partie avec un feu neuf du pili-pili à l'est de la mascotte, et un légume de cette sorte dessus. */
const gameWithEnemyInPiliPiliFire = (kind: EnemyKind): GameState => {
  const game = addEnemy(gameWithPiliPili(), kind, east);

  return { ...game, piliPiliFlames: [{ id: 100, position: east, ticksLeft: UPGRADES.piliPili.burnTicks }] };
};

/** La partie après ces ticks, une flamme neuve à chaque tick sous le premier légume, où qu'il ait marché. */
const stayInFire = (start: GameState, ticks: number): GameState => {
  let state = start;

  for (let tick = 0; tick < ticks; tick++) {
    const flame = { id: 100, position: state.enemies[0].position, ticksLeft: TICKS_PER_SECOND };
    state = play({ ...state, piliPiliFlames: [flame] }, 1).state;
  }

  return state;
};

describe("a vegetable in the fire of the pili-pili", () => {
  test("is burnt as soon as it touches a flame", () => {
    const game = gameWithEnemyInPiliPiliFire("onion");

    const { state, events } = play(game, 1);

    expect(state.enemies[0].health).toBe(ENEMIES.onion.health - 1);
    expect(events.map((event) => event.type)).toEqual(["enemyHit"]);
  });

  test("loses 1 health every half second it stays", () => {
    const start = gameWithEnemyInPiliPiliFire("onion");
    const gameWithToughOnion = { ...start, enemies: [{ ...start.enemies[0], health: 100 }] };

    const halfASecondLater = stayInFire(gameWithToughOnion, TICKS_PER_SECOND / 2);
    const oneTickLater = stayInFire(halfASecondLater, 1);

    expect(halfASecondLater.enemies[0].health).toBe(99);
    expect(oneTickLater.enemies[0].health).toBe(98);
  });

  test("loses no more on several flames than on one", () => {
    const game = gameWithEnemyInPiliPiliFire("onion");
    const onThreeFlames = { ...game, piliPiliFlames: [100, 101, 102].map((id) => ({ id, position: east, ticksLeft: TICKS_PER_SECOND })) };

    const { state } = play(onThreeFlames, 1);

    expect(state.enemies[0].health).toBe(ENEMIES.onion.health - 1);
  });

  test("gives its points and its drop when the fire beats it", () => {
    const game = gameWithEnemyInPiliPiliFire("sprout");
    const almostBeaten = { ...game, enemies: [{ ...game.enemies[0], health: 1, jump: null, hasCalledGuard: true }] };

    const { state } = play(almostBeaten, 1);

    expect(state.enemies).toEqual([]);
    expect(state.cholesterolScore).toBe(ENEMIES.sprout.points);
    // Un boss lâche toujours un objet.
    expect(state.drops).toHaveLength(1);
  });

  test("is not burnt beside a flame", () => {
    const game = gameWithEnemyInPiliPiliFire("onion");
    const beside = { x: east.x, y: east.y + UPGRADES.piliPili.radius + ENEMIES.onion.radius + 5 };
    const gameBesideFlame = { ...game, piliPiliFlames: [{ id: 100, position: beside, ticksLeft: TICKS_PER_SECOND }] };

    const { state } = play(gameBesideFlame, 1);

    expect(state.enemies[0].health).toBe(ENEMIES.onion.health);
  });

  test("is not burnt while it is in the air", () => {
    const game = gameWithEnemyInPiliPiliFire("sprout");
    const airborne = { phase: "airborne" as const, ticksLeft: 20, from: east, target: east };
    const jumping = { ...game, enemies: [{ ...game.enemies[0], jump: airborne }] };

    const { state } = play(jumping, 1);

    expect(state.enemies[0].health).toBe(ENEMIES.sprout.health);
  });
});

test("the fire of the pili-pili does nothing to Bintje", () => {
  const game = { ...gameWithPiliPili(), piliPiliFlames: [{ id: 100, position: center, ticksLeft: UPGRADES.piliPili.burnTicks }] };

  const { state, events } = play(game, TICKS_PER_SECOND);

  expect(state.player.vitamins).toBe(0);
  expect(events).toEqual([]);
});
