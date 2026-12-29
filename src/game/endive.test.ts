import { ENEMIES, ENDIVE_CHARGE, ENDIVE_FAN, TICKS_PER_SECOND, WAVES } from "./config";
import { distanceBetween } from "./geometry";
import { GameState, Point } from "./state";
import { addEnemy, gameWithPlayerAt, movePlayerTo, play } from "./testGames";

const center = { x: 500, y: 850 };
const east = { x: 850, y: 850 };

const playWave = (wave: number) => play({ ...gameWithPlayerAt(center), waveNumber: wave - 1 }, WAVES.pauseTicks);

const bossKindsAtWave = (wave: number) =>
  playWave(wave).state.enemies.filter((enemy) => ENEMIES[enemy.kind].isBoss).map((enemy) => enemy.kind);

// Le Baron face à une mascotte qui ne craint rien.
const gameWithBaron = (position: Point = east): GameState => {
  const start = gameWithPlayerAt(center);
  const player = { ...start.player, protectedTicks: 100_000 };

  return addEnemy({ ...start, player, waveNumber: 1 }, "endive", position);
};

const baronWithLife = (health: number): GameState => {
  const game = gameWithBaron();

  return { ...game, enemies: [{ ...game.enemies[0], health }] };
};

// Hors de portée de sa charge : seuls sa marche et ses éventails jouent.
const farEast = { x: center.x + ENDIVE_CHARGE.range + 200, y: center.y };

describe("the two bosses", () => {
  test("take turns: the Brussels sprout at the waves 5 and 15, the Baron Chicon at the waves 10 and 20", () => {
    const bosses = [5, 10, 15, 20].map(bossKindsAtWave);

    expect(bosses).toEqual([["sprout"], ["endive"], ["sprout"], ["endive"]]);
  });

  test("the Baron Chicon comes with carrots, and tougher at his second visit", () => {
    const first = playWave(10).state.enemies;
    const second = playWave(20).state.enemies;

    expect(first.filter((enemy) => enemy.kind === "carrot")).toHaveLength(WAVES.boss.escortCarrots);
    expect(first[0].health).toBe(2 * ENEMIES.endive.health);
    expect(second[0].health).toBe(4 * ENEMIES.endive.health);
  });
});

describe("the Baron Chicon's attacks", () => {
  test("throws a fan of five bitter leaves toward the mascot", () => {
    const { state } = play(gameWithBaron(farEast), ENDIVE_FAN.cooldownTicks);

    const headings = new Set(state.enemyShots.map(({ velocity }) => (velocity.y / -velocity.x).toFixed(2)));
    expect(state.enemyShots.map((shot) => shot.kind)).toEqual(new Array(5).fill("bitterLeaf"));
    expect(state.enemyShots.every((shot) => shot.velocity.x < 0)).toBe(true);
    expect(headings).toEqual(new Set(["-0.50", "-0.25", "0.00", "0.25", "0.50"]));
  });

  test("shows the line of its charge before it charges straight to where the mascot stood", () => {
    const windup = play(gameWithBaron(), 1).state;
    const gone = movePlayerTo(windup, { x: center.x, y: center.y + 300 });

    const beforeCharge = play(gone, ENDIVE_CHARGE.windupTicks - 1).state;
    const charged = play(beforeCharge, ENDIVE_CHARGE.dashTicks).state;

    expect(windup.enemies[0].dash).toMatchObject({ phase: "windup", direction: { x: -1, y: 0 } });
    expect(beforeCharge.enemies[0].position).toEqual(windup.enemies[0].position);
    expect(charged.enemies[0].position.y).toBe(center.y);
    expect(east.x - charged.enemies[0].position.x).toBeGreaterThan(300);
  });

  test("throws no leaf while it prepares and makes its charge", () => {
    const game = gameWithBaron();
    const ready = { ...game, enemies: [{ ...game.enemies[0], gunCooldownTicks: 1 }] };

    const { state } = play(ready, ENDIVE_CHARGE.windupTicks + ENDIVE_CHARGE.dashTicks);

    expect(state.enemyShots).toEqual([]);
  });
});

describe("the Baron Chicon at half its life", () => {
  test("sheds its leaves: smaller and faster, with the life it has left", () => {
    const before = play(baronWithLife(ENEMIES.endive.health / 2 + 1), 1).state;

    const { state } = play(baronWithLife(ENEMIES.endive.health / 2), 1);

    expect(before.enemies[0].kind).toBe("endive");
    expect(state.enemies[0]).toMatchObject({ kind: "endiveHeart", health: ENEMIES.endive.health / 2, maxHealth: ENEMIES.endive.health });
    expect(ENEMIES.endiveHeart.radius).toBeLessThan(ENEMIES.endive.radius);
    expect(ENEMIES.endiveHeart.speed).toBeGreaterThan(ENEMIES.endive.speed);
  });

  test("calls no guard of peas", () => {
    const { state } = play(baronWithLife(ENEMIES.endive.health / 2), 5 * TICKS_PER_SECOND);

    expect(state.enemies).toHaveLength(1);
  });

  test("keeps charging once its leaves are shed", () => {
    const shed = play(baronWithLife(ENEMIES.endive.health / 2), 1).state;
    const start = shed.enemies[0].position;

    const { state } = play(shed, 2 * TICKS_PER_SECOND);

    expect(distanceBetween(start, state.enemies[0].position)).toBeGreaterThan(200);
  });
});
