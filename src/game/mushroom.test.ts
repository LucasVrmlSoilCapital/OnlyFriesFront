import { ENEMIES, MUSHROOM_GUN, SPORE_PATCH } from "./config";
import { createGame } from "./createGame";
import { EnemyKind, GameState } from "./state";
import { addEnemy, gameWithPlayerAt, movePlayerTo, play, playWaveAt } from "./testGames";

const center = { x: 500, y: 500 };

/** Les ennemis d'une sorte que la vague amène, ceux qui attendent une place compris. */
const countInWave = (wave: number, kind: EnemyKind): number => {
  const { state } = playWaveAt(createGame(1).player.position, wave);

  return [...state.enemies, ...state.waitingEnemies].filter((enemy) => enemy.kind === kind).length;
};

describe("the mushroom in the waves", () => {
  test("first comes at the eleventh wave, one of them", () => {
    expect(countInWave(9, "mushroom")).toBe(0);
    expect(countInWave(11, "mushroom")).toBe(1);
  });

  test("comes half a mushroom more at each later wave", () => {
    expect(countInWave(12, "mushroom")).toBe(1);
    expect(countInWave(13, "mushroom")).toBe(2);
    expect(countInWave(14, "mushroom")).toBe(2);
    expect(countInWave(16, "mushroom")).toBe(3);
  });

  test("never replaces the bosses of a wave", () => {
    expect(countInWave(15, "mushroom")).toBe(0);
    expect(countInWave(20, "mushroom")).toBe(0);
  });
});

/** Le chemin du champignon vers la mascotte en 30 ticks, depuis cette distance : négatif quand il recule. */
const walkedByMushroomFrom = (distance: number): number => {
  const start = addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "mushroom", { x: center.x + distance, y: center.y });

  const { state } = play(start, 30);

  return center.x + distance - state.enemies[0].position.x;
};

describe("the mushroom's kept distance", () => {
  const { keptDistance, tolerance } = MUSHROOM_GUN;
  const walk = 30 * ENEMIES.mushroom.speed;

  test("walks up to Bintje when it is too far", () => {
    expect(walkedByMushroomFrom(keptDistance + tolerance + 100)).toBeCloseTo(walk);
  });

  test("backs off when Bintje comes too close", () => {
    expect(walkedByMushroomFrom(keptDistance - tolerance - 100)).toBeCloseTo(-walk);
  });

  test("stands still at its distance", () => {
    expect(walkedByMushroomFrom(keptDistance)).toBe(0);
  });
});

const gameWithMushroomAt = (distance: number): GameState =>
  addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "mushroom", { x: center.x + distance, y: center.y });

describe("the mushroom's spore patches", () => {
  const { cooldownTicks, keptDistance, range } = MUSHROOM_GUN;
  const patchTicks = SPORE_PATCH.warningTicks + SPORE_PATCH.bloomTicks;

  test("is sown where Bintje stands, once the mushroom is ready", () => {
    const readying = play(gameWithMushroomAt(keptDistance), cooldownTicks - 1).state;
    const steppedAside = movePlayerTo(readying, { x: center.x, y: center.y + 30 });

    const { state } = play(steppedAside, 1);

    expect(readying.sporePatches).toEqual([]);
    expect(state.sporePatches).toEqual([expect.objectContaining({ position: { x: center.x, y: center.y + 30 }, ticksLeft: patchTicks })]);
  });

  test("is sown again each time the mushroom is ready", () => {
    const { state } = play(gameWithMushroomAt(keptDistance), 2 * cooldownTicks);

    expect(state.sporePatches).toHaveLength(2);
  });

  test("is not sown when Bintje is out of reach", () => {
    const game = gameWithMushroomAt(keptDistance);
    const ready = { ...game, enemies: [{ ...game.enemies[0], gunCooldownTicks: 1 }] };
    const outOfReach = movePlayerTo(ready, { x: center.x + keptDistance - range - 100, y: center.y });

    const { state } = play(outOfReach, 1);

    expect(state.sporePatches).toEqual([]);
  });
});
