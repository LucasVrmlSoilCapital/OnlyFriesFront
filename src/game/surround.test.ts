import { ENEMIES, PLAYER, TICKS_PER_SECOND } from "./config";
import { distanceBetween } from "./geometry";
import { Enemy, GameState, Point } from "./state";
import { addEnemy, gameAtWave3, play } from "./testGames";

const bintjeAt = { x: 900, y: 900 };
// 480 east of the mascot: a vegetable whose side is south is not on its side yet.
const eastOfHer = { x: 1380, y: 900 };
// Closer, for the big vegetables: the fountain is in the way of a boss at 480.
const nearerEastOfHer = { x: 1200, y: 900 };
// A vegetable's side comes from its number: number 5 gives south.
const SOUTH_ID = 5;
const NORTH_ID = 13;
const SOUTH_EAST_ID = 3;
const WEST_ID = 9;
// The number of a runner that cuts off the path, and whose side would be south.
const SOUTH_CUTTER_ID = 4;

// In columns of four, the first one 500 to the east.
const carrotsEastOf = (playerAt: Point, count: number): GameState => {
  const positions = Array.from({ length: count }, (_, index) => ({
    x: playerAt.x + 500 + (index % 4) * 50,
    y: playerAt.y - 100 + Math.floor(index / 4) * 65,
  }));

  return positions.reduce((game, position) => addEnemy(game, "carrot", position), gameAtWave3(playerAt));
};

// Each vegetable that reaches the mascot is removed: those touching her do not block the next ones.
const sidesOfArrival = (start: GameState, ticks: number): Set<number> => {
  const sides = new Set<number>();
  const contactDistance = ENEMIES.carrot.radius + PLAYER.radius;
  let game = start;

  for (let tick = 0; tick < ticks; tick++) {
    game = play(game, 1).state;
    const { position: playerAt } = game.player;
    const arrived = game.enemies.filter((enemy) => distanceBetween(enemy.position, playerAt) <= contactDistance);
    sidesOf(arrived, playerAt).forEach((side) => sides.add(side));
    game = { ...game, enemies: game.enemies.filter((enemy) => !arrived.includes(enemy)) };
  }

  return sides;
};

// Eight equal parts around the mascot, the first centred east.
const sidesOf = (enemies: Enemy[], playerAt: Point): number[] =>
  enemies.map(({ position }) => {
    const turns = Math.atan2(position.y - playerAt.y, position.x - playerAt.x) / (2 * Math.PI);

    return (Math.round(turns * 8) + 8) % 8;
  });

describe("the crowd that spreads around the mascot", () => {
  test("a vegetable that is not on its side walks round her to it", () => {
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: SOUTH_ID }, "carrot", eastOfHer);

    const { state } = play(game, 1);

    // The carrot takes a step of 3 toward the south-east position, 220 from the mascot, (1055.563, 1055.563).
    expect(distanceBetween(state.enemies[0].position, { x: 1377.295, y: 901.297 })).toBeCloseTo(0);
  });

  test("a vegetable on its side walks straight at her", () => {
    const southOfHer = { x: 900, y: 1380 };
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: SOUTH_ID }, "carrot", southOfHer);

    const { state } = play(game, 1);

    expect(distanceBetween(state.enemies[0].position, { x: 900, y: 1377 })).toBeCloseTo(0);
  });

  test("a vegetable about to touch her walks straight at her", () => {
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: SOUTH_ID }, "carrot", { x: 960, y: 900 });

    const { state } = play(game, 1);

    expect(distanceBetween(state.enemies[0].position, { x: 957, y: 900 })).toBeCloseTo(0);
  });

  test("a vegetable 65 from her still goes round", () => {
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: SOUTH_ID }, "carrot", { x: 965, y: 900 });

    const { state } = play(game, 1);

    expect(state.enemies[0].position.y).toBeGreaterThan(900);
  });

  test("no vegetable goes round her before wave 3", () => {
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: SOUTH_ID, waveNumber: 2 }, "carrot", eastOfHer);

    const { state } = play(game, 1);

    expect(state.enemies[0].position.y).toBeCloseTo(900);
  });

  test.each(["tomato", "peapod", "pea", "chili", "onion", "broccoliStalk"] as const)("a %s goes round her too", (kind) => {
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: SOUTH_ID }, kind, eastOfHer);

    const { state } = play(game, 1);

    expect(state.enemies[0].position.y).toBeGreaterThan(900);
  });

  test.each(["corn", "mushroom", "garlic", "broccoli", "sprout", "endive"] as const)("a %s does not go round her", (kind) => {
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: SOUTH_ID }, kind, nearerEastOfHer);

    const { state } = play(game, 1);

    expect(state.enemies[0].position.y).toBeCloseTo(900);
  });

  test("a runner that cuts her path never takes a side", () => {
    // Even number: a runner that cuts off the path. At 100, it is too close to cut it off.
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: SOUTH_CUTTER_ID }, "carrot", { x: 1000, y: 900 });

    const { state } = play(game, 1);

    expect(distanceBetween(state.enemies[0].position, { x: 997, y: 900 })).toBeCloseTo(0);
  });

  test("a vegetable goes round her the short way", () => {
    // From east to north, the shortest way is through the north-east.
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: NORTH_ID }, "carrot", eastOfHer);

    const { state } = play(game, 1);

    expect(state.enemies[0].position.y).toBeLessThan(900);
  });

  test("a crowd that enters from the east arrives at her from at least six of the eight sides", () => {
    const crowd = carrotsEastOf(bintjeAt, 16);

    const sides = sidesOfArrival(crowd, 6 * TICKS_PER_SECOND);

    expect(sides.size).toBeGreaterThanOrEqual(6);
  });

  test("a vegetable whose side is off the map walks straight at her", () => {
    // The mascot is against the south edge: the south position is off the map, so both ways are closed.
    const atSouthEdge = { x: 900, y: 1960 };
    const game = addEnemy({ ...gameAtWave3(atSouthEdge), nextId: SOUTH_ID }, "carrot", { x: 1380, y: 1960 });

    const { state } = play(game, 1);

    expect(distanceBetween(state.enemies[0].position, { x: 1377, y: 1960 })).toBeCloseTo(0);
  });

  test("a vegetable whose side is inside a prop walks straight at her", () => {
    // The south-east position, (1500, 950), is in the middle of a fountain.
    const nearFountain = { x: 1344.437, y: 794.437 };
    const game = addEnemy({ ...gameAtWave3(nearFountain), nextId: SOUTH_EAST_ID }, "carrot", { x: 1700, y: 794.437 });

    const { state } = play(game, 1);

    expect(distanceBetween(state.enemies[0].position, { x: 1697, y: 794.437 })).toBeCloseTo(0);
  });

  test("a vegetable takes the way round that stays on the map", () => {
    // Against the south edge, the way through the south-east leaves the map: the north-east one remains.
    const atSouthEdge = { x: 900, y: 1960 };
    const game = addEnemy({ ...gameAtWave3(atSouthEdge), nextId: WEST_ID }, "carrot", { x: 1380, y: 1960 });

    const { state } = play(game, 1);

    expect(state.enemies[0].position.y).toBeLessThan(1960);
  });
});
