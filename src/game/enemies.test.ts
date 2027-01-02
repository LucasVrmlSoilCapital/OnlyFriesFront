import { CORN_GUN, CORN_KERNEL, ENEMIES, MAP, PLAYER, WAVES } from "./config";
import { distanceBetween } from "./geometry";
import { EnemyKind } from "./state";
import { addEnemy, gameWithPlayerAt, play } from "./testGames";

const center = { x: 500, y: 500 };

describe("enemies", () => {
  test("the broccoli is the slow tough enemy and the carrot the fast weak one", () => {
    let game = addEnemy(gameWithPlayerAt(center), "broccoli", { x: 100, y: 500 });
    game = addEnemy(game, "carrot", { x: 900, y: 500 });

    const { state } = play(game, 60);

    const [broccoli, carrot] = state.enemies;
    expect(broccoli.position.x).toBeCloseTo(100 + 60 * ENEMIES.broccoli.speed);
    expect(carrot.position.x).toBeCloseTo(900 - 60 * ENEMIES.carrot.speed);
    expect(carrot.position.x - 500).toBeLessThan(500 - broccoli.position.x);
    expect(broccoli.health).toBeGreaterThan(carrot.health);
  });

  test("a prop blocks an enemy that walks into it", () => {
    const barrel = MAP.props[0];
    const game = addEnemy(
      gameWithPlayerAt({ x: barrel.position.x + 100, y: barrel.position.y }),
      "carrot",
      { x: barrel.position.x - 100, y: barrel.position.y },
    );

    const { state } = play(game, 120);

    expect(state.enemies[0].position).toEqual({
      x: barrel.position.x - barrel.radius - ENEMIES.carrot.radius,
      y: barrel.position.y,
    });
  });

  test("the corn comes closer until it is at its distance from the player", () => {
    const game = addEnemy(gameWithPlayerAt(center), "corn", { x: 950, y: 500 });

    const { state } = play(game, 300);

    const distance = distanceBetween(center, state.enemies[0].position);
    expect(distance).toBeLessThanOrEqual(CORN_GUN.keptDistance + CORN_GUN.tolerance);
    expect(distance).toBeGreaterThanOrEqual(CORN_GUN.keptDistance - CORN_GUN.tolerance);
  });

  test("the corn backs away from a player who comes too close", () => {
    const game = addEnemy(gameWithPlayerAt(center), "corn", { x: 560, y: 500 });

    const { state } = play(game, 10);

    expect(state.enemies[0].position.x).toBeCloseTo(560 + 10 * ENEMIES.corn.speed);
  });

  test("the corn shoots a kernel at the player at a limited rate", () => {
    const game = addEnemy(gameWithPlayerAt(center), "corn", { x: 500 + CORN_GUN.keptDistance, y: 500 });

    const { state, events } = play(game, CORN_GUN.cooldownTicks);

    expect(events).toEqual([{ type: "shotFired", shooter: "enemy", position: state.enemies[0].position }]);
    expect(state.enemyShots[0].velocity).toEqual({ x: -CORN_KERNEL.speed, y: 0 });
  });

  // The corn is ready to shoot. It walks one step before shooting: it starts `distance` away plus that step.
  const eventsOfReadyCornAt = (distance: number) => {
    const game = addEnemy(gameWithPlayerAt(center), "corn", { x: center.x + distance + ENEMIES.corn.speed, y: center.y });

    return play({ ...game, enemies: [{ ...game.enemies[0], gunCooldownTicks: 1 }] }, 1).events;
  };

  test("a corn shoots at a mascot 399 away, just inside its range of 400", () => {
    const events = eventsOfReadyCornAt(399);

    expect(events.map(({ type }) => type)).toEqual(["shotFired"]);
  });

  test("a corn does not shoot at a mascot 401 away, just outside its range of 400", () => {
    const events = eventsOfReadyCornAt(401);

    expect(events).toEqual([]);
  });

  test("a prop stops a kernel before the player behind it", () => {
    const barrel = MAP.props[0];
    const behindBarrel = { x: barrel.position.x - 100, y: barrel.position.y };
    const cornPosition = { x: behindBarrel.x + CORN_GUN.keptDistance, y: barrel.position.y };
    const game = addEnemy(gameWithPlayerAt(behindBarrel), "corn", cornPosition);

    const fired = play(game, CORN_GUN.cooldownTicks);
    const { state } = play(fired.state, 60);

    expect(fired.state.enemyShots).toHaveLength(1);
    expect(state.enemyShots).toEqual([]);
    expect(state.player.vitamins).toBe(0);
  });

  test("two enemies that overlap move apart", () => {
    let game = addEnemy(gameWithPlayerAt(center), "broccoli", { x: 100, y: 500 });
    game = addEnemy(game, "broccoli", { x: 100, y: 510 });

    const { state } = play(game, 1);

    const [first, second] = state.enemies;
    expect(distanceBetween(first.position, second.position)).toBeCloseTo(2 * ENEMIES.broccoli.radius);
  });

  test("two enemies on the same spot move apart", () => {
    let game = addEnemy(gameWithPlayerAt(center), "carrot", { x: 100, y: 500 });
    game = addEnemy(game, "carrot", { x: 100, y: 500 });

    const { state } = play(game, 1);

    const [first, second] = state.enemies;
    expect(distanceBetween(first.position, second.position)).toBeCloseTo(2 * ENEMIES.carrot.radius);
  });

  test("an enemy that reaches the player stops against it instead of walking over it", () => {
    const game = addEnemy(gameWithPlayerAt(center), "carrot", { x: 600, y: 500 });

    const { state } = play(game, 120);

    const distance = distanceBetween(center, state.enemies[0].position);
    expect(distance).toBeGreaterThan(ENEMIES.carrot.radius + PLAYER.radius - 2);
    expect(distance).toBeLessThanOrEqual(ENEMIES.carrot.radius + PLAYER.radius);
    expect(state.player.vitamins).toBeGreaterThan(0);
  });
});

describe("the pace of the enemies", () => {
  const carrotWalk = (waveNumber: number) => {
    const game = { ...gameWithPlayerAt(center), waveNumber, ticksBeforeNextWave: 1000 };

    const { state } = play(addEnemy(game, "carrot", { x: 900, y: 500 }), 30);

    return 900 - state.enemies[0].position.x;
  };

  // The way covered in one tick, in the player's sight and out of reach of a dash.
  const fastestStepOf = (kind: EnemyKind, { garlicBeside = false } = {}) => {
    const start = { x: 900, y: 500 };
    const game = { ...gameWithPlayerAt(center), waveNumber: 100, ticksBeforeNextWave: 1000 };
    const gameWithEnemy = addEnemy(game, kind, start);
    // With 1 point of life, an onion has lost its layers and walks at its fastest.
    const dyingEnemy = { ...gameWithEnemy.enemies[0], health: 1 };

    const gameWithEnemyAlone = { ...gameWithEnemy, enemies: [dyingEnemy] };
    const gameToPlay = garlicBeside ? addEnemy(gameWithEnemyAlone, "garlic", { x: start.x, y: start.y + 100 }) : gameWithEnemyAlone;

    const { state } = play(gameToPlay, 1);

    return distanceBetween(start, state.enemies[0].position);
  };

  test("each wave makes the enemies a little faster", () => {
    expect(carrotWalk(1)).toBeCloseTo(30 * ENEMIES.carrot.speed);
    expect(carrotWalk(5)).toBeCloseTo(30 * ENEMIES.carrot.speed * (1 + 4 * WAVES.speed.addedPerWave));
  });

  test("the enemies stop getting faster at a ceiling", () => {
    expect(carrotWalk(100)).toBeCloseTo(30 * ENEMIES.carrot.speed * WAVES.speed.highestFactor);
  });

  test("no kind of enemy in the player's sight walks as fast as the mascot, even in a very late wave", () => {
    const kinds = Object.keys(ENEMIES) as EnemyKind[];

    const kindsAsFastAsMascot = kinds.filter((kind) => fastestStepOf(kind) >= PLAYER.speed);

    expect(kindsAsFastAsMascot).toEqual([]);
  });

  test("no kind of enemy sped up by a garlic walks as fast as the mascot, even in a very late wave", () => {
    const kinds = Object.keys(ENEMIES) as EnemyKind[];

    const kindsAsFastAsMascot = kinds.filter((kind) => fastestStepOf(kind, { garlicBeside: true }) >= PLAYER.speed);

    expect(kindsAsFastAsMascot).toEqual([]);
  });

  test("an enemy out of the player's sight hurries", () => {
    const farAway = { x: 1900, y: 1900 };
    const game = addEnemy(gameWithPlayerAt(center), "broccoli", farAway);

    const { state } = play(game, 1);

    const walked = distanceBetween(farAway, state.enemies[0].position);
    expect(walked).toBeCloseTo(ENEMIES.broccoli.speed * WAVES.speed.hurryFactor);
  });
});
