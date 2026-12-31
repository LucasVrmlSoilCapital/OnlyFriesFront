import { CORN_GUN, CORN_KERNEL, ENEMIES, MAP, POPCORN } from "./config";
import { distanceBetween } from "./geometry";
import { Point } from "./state";
import { addEnemy, gameWithPlayerAt, movePlayerTo, play } from "./testGames";

// La mascotte là où le maïs la vise, et le maïs à `CORN_GUN.keptDistance` d'elle, en biais.
const aimedAt = { x: 1000, y: 1000 };
const cornPosition = { x: 1156, y: 1208 };
const farFromTheShot = { x: 1000, y: 600 };

// Le grain avance une fois dès le tick du tir.
const TICKS_FROM_SHOT_TO_BURST = CORN_GUN.keptDistance / CORN_KERNEL.speed - 1;

// Le grain vient d'être tiré sur `aimedAt`, et la mascotte est partie en `position`.
const kernelFiredThenPlayerAt = (position: Point) => {
  const game = addEnemy(gameWithPlayerAt(aimedAt), "corn", cornPosition);

  return movePlayerTo(play(game, CORN_GUN.cooldownTicks).state, position);
};

const rounded = ({ x, y }: Point): string => `${x.toFixed(2)} ${y.toFixed(2)}`;

describe("the popcorn", () => {
  test("a kernel bursts where the corn aimed into four pieces, in a cross turned from its direction", () => {
    const fired = kernelFiredThenPlayerAt(farFromTheShot);

    const justBefore = play(fired, TICKS_FROM_SHOT_TO_BURST - 1).state;
    const { state } = play(justBefore, 1);

    expect(justBefore.enemyShots.map((shot) => shot.kind)).toEqual(["kernel"]);
    expect(state.enemyShots.map((shot) => shot.kind)).toEqual(["popcorn", "popcorn", "popcorn", "popcorn"]);
    expect(state.enemyShots.map((shot) => shot.position)).toEqual([aimedAt, aimedAt, aimedAt, aimedAt]);
    // Le grain allait en (-3, -4) par tick : chaque morceau part à 45 degrés de cette direction, à la même vitesse.
    expect(state.enemyShots.map((shot) => rounded(shot.velocity)).sort()).toEqual(
      ["0.71 -4.95", "4.95 0.71", "-0.71 4.95", "-4.95 -0.71"].sort(),
    );
  });

  test("a kernel that bursts says where", () => {
    const justBefore = play(kernelFiredThenPlayerAt(farFromTheShot), TICKS_FROM_SHOT_TO_BURST - 1).state;

    const { events } = play(justBefore, 1);

    expect(events).toEqual([{ type: "shotBurst", position: aimedAt }]);
  });

  test("a kernel whose aimed point falls between two steps of its flight bursts within half a step of that point", () => {
    const game = addEnemy(gameWithPlayerAt(aimedAt), "corn", { x: aimedAt.x + 263, y: aimedAt.y });
    const fired = movePlayerTo(play(game, CORN_GUN.cooldownTicks).state, farFromTheShot);

    const { state } = play(fired, 52);

    expect(state.enemyShots.map((shot) => shot.kind)).toEqual(["popcorn", "popcorn", "popcorn", "popcorn"]);
    expect(distanceBetween(state.enemyShots[0].position, aimedAt)).toBeLessThanOrEqual(CORN_KERNEL.speed / 2);
  });

  test("the pieces of a burst kernel fly a short way, then disappear without bursting again", () => {
    const burst = play(kernelFiredThenPlayerAt(farFromTheShot), TICKS_FROM_SHOT_TO_BURST).state;

    const almostLanded = play(burst, POPCORN.reachTicks - 1).state;
    const { state } = play(almostLanded, 1);

    // 29 pas de 5 sur les 150 du vol.
    almostLanded.enemyShots.forEach((shot) => expect(distanceBetween(shot.position, aimedAt)).toBeCloseTo(145));
    expect(almostLanded.enemyShots).toHaveLength(4);
    expect(state.enemyShots).toEqual([]);
  });

  test("a piece fills half the vitamins of a kernel, and the next one none while the mascot is protected", () => {
    const piece = { id: 90, kind: "popcorn" as const, position: { x: 530, y: 500 }, velocity: { x: -POPCORN.speed, y: 0 } };
    const laterPiece = { ...piece, id: 91, position: { x: 580, y: 500 } };
    const game = { ...gameWithPlayerAt({ x: 500, y: 500 }), enemyShots: [piece, laterPiece] };

    const { state } = play(game, 15);

    expect(state.player.vitamins).toBe(6);
    expect(state.enemyShots).toEqual([]);
  });

  test("a kernel that hits the mascot before the aimed point does not burst", () => {
    const onTheWay = { x: 1060, y: 1080 };
    const fired = kernelFiredThenPlayerAt(onTheWay);

    const { state } = play(fired, TICKS_FROM_SHOT_TO_BURST);

    expect(state.player.vitamins).toBe(CORN_KERNEL.damage);
    expect(state.enemyShots).toEqual([]);
  });

  test("a kernel that hits a prop before the aimed point does not burst", () => {
    const barrel = MAP.props[0];
    const behindBarrel = { x: barrel.position.x - 100, y: barrel.position.y };
    const corn = { x: behindBarrel.x + CORN_GUN.keptDistance, y: barrel.position.y };
    const game = addEnemy(gameWithPlayerAt(behindBarrel), "corn", corn);
    const fired = movePlayerTo(play(game, CORN_GUN.cooldownTicks).state, farFromTheShot);

    const { state } = play(fired, TICKS_FROM_SHOT_TO_BURST);

    expect(state.enemyShots).toEqual([]);
  });

  test("a kernel that leaves the map as it reaches the aimed point does not burst", () => {
    // Le cinquième pas, le dernier, sort de la carte.
    const kernel = { id: 90, kind: "kernel" as const, position: { x: 20, y: 500 }, velocity: { x: -CORN_KERNEL.speed, y: 0 }, ticksLeft: 5 };
    const game = { ...gameWithPlayerAt(farFromTheShot), enemyShots: [kernel] };

    const { state } = play(game, kernel.ticksLeft);

    expect(state.enemyShots).toEqual([]);
  });

  test("a piece flies through a vegetable without hurting it", () => {
    const piece = { id: 90, kind: "popcorn" as const, position: { x: 530, y: 500 }, velocity: { x: -POPCORN.speed, y: 0 } };
    const game = addEnemy({ ...gameWithPlayerAt(farFromTheShot), enemyShots: [piece] }, "broccoli", { x: 500, y: 500 });

    const { state } = play(game, 8);

    expect(state.enemies[0].health).toBe(ENEMIES.broccoli.health);
    expect(state.enemyShots.map((shot) => shot.kind)).toEqual(["popcorn"]);
  });
});
