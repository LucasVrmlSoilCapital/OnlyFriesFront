import { ENEMIES, PLAYER, TICKS_PER_SECOND } from "./config";
import { distanceBetween } from "./geometry";
import { Enemy, GameState, Point } from "./state";
import { addEnemy, gameAtWave3, play } from "./testGames";

const bintjeAt = { x: 900, y: 900 };
// À 480 à l'est de la mascotte : un légume dont le côté est le sud n'est pas encore sur son côté.
const eastOfHer = { x: 1380, y: 900 };
// Plus près, pour les grands légumes : la fontaine gêne un boss à 480.
const nearerEastOfHer = { x: 1200, y: 900 };
// Le côté d'un légume vient de son numéro : le numéro 5 donne le sud.
const SOUTH_ID = 5;
const NORTH_ID = 13;
const SOUTH_EAST_ID = 3;
const WEST_ID = 9;
// Le numéro d'un coureur qui coupe la route, et dont le côté serait le sud.
const SOUTH_CUTTER_ID = 4;

// En colonnes de quatre, la première à 500 à l'est.
const carrotsEastOf = (playerAt: Point, count: number): GameState => {
  const positions = Array.from({ length: count }, (_, index) => ({
    x: playerAt.x + 500 + (index % 4) * 50,
    y: playerAt.y - 100 + Math.floor(index / 4) * 65,
  }));

  return positions.reduce((game, position) => addEnemy(game, "carrot", position), gameAtWave3(playerAt));
};

// Chaque légume qui arrive sur la mascotte est retiré : ceux qui la touchent ne bloquent pas les suivants.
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

// Huit parts égales autour de la mascotte, la première centrée à l'est.
const sidesOf = (enemies: Enemy[], playerAt: Point): number[] =>
  enemies.map(({ position }) => {
    const turns = Math.atan2(position.y - playerAt.y, position.x - playerAt.x) / (2 * Math.PI);

    return (Math.round(turns * 8) + 8) % 8;
  });

describe("the crowd that spreads around the mascot", () => {
  test("a vegetable that is not on its side walks round her to it", () => {
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: SOUTH_ID }, "carrot", eastOfHer);

    const { state } = play(game, 1);

    // La carotte va d'un pas de 3 vers la place au sud-est, à 220 de la mascotte, (1055.563, 1055.563).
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
    // Numéro pair : un coureur qui coupe la route. À 100, il est trop près pour la couper.
    const game = addEnemy({ ...gameAtWave3(bintjeAt), nextId: SOUTH_CUTTER_ID }, "carrot", { x: 1000, y: 900 });

    const { state } = play(game, 1);

    expect(distanceBetween(state.enemies[0].position, { x: 997, y: 900 })).toBeCloseTo(0);
  });

  test("a vegetable goes round her the short way", () => {
    // D'est au nord, le plus court passe par le nord-est.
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
    // La mascotte est contre le bord sud : la place au sud est hors de la carte, donc les deux chemins sont fermés.
    const atSouthEdge = { x: 900, y: 1960 };
    const game = addEnemy({ ...gameAtWave3(atSouthEdge), nextId: SOUTH_ID }, "carrot", { x: 1380, y: 1960 });

    const { state } = play(game, 1);

    expect(distanceBetween(state.enemies[0].position, { x: 1377, y: 1960 })).toBeCloseTo(0);
  });

  test("a vegetable whose side is inside a prop walks straight at her", () => {
    // La place au sud-est, (1500, 950), est au milieu d'une fontaine.
    const nearFountain = { x: 1344.437, y: 794.437 };
    const game = addEnemy({ ...gameAtWave3(nearFountain), nextId: SOUTH_EAST_ID }, "carrot", { x: 1700, y: 794.437 });

    const { state } = play(game, 1);

    expect(distanceBetween(state.enemies[0].position, { x: 1697, y: 794.437 })).toBeCloseTo(0);
  });

  test("a vegetable takes the way round that stays on the map", () => {
    // Contre le bord sud, le chemin par le sud-est sort de la carte : il reste le nord-est.
    const atSouthEdge = { x: 900, y: 1960 };
    const game = addEnemy({ ...gameAtWave3(atSouthEdge), nextId: WEST_ID }, "carrot", { x: 1380, y: 1960 });

    const { state } = play(game, 1);

    expect(state.enemies[0].position.y).toBeLessThan(1960);
  });
});
