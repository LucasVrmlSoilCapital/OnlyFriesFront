import { ENEMIES, ENDIVE_CHARGE, ENDIVE_FAN, ENDIVE_LEAF, TICKS_PER_SECOND, WAVES } from "./config";
import { distanceBetween } from "./geometry";
import { GameState, MoveDirection, Point } from "./state";
import { addEnemy, gameWithPlayerAt, IDLE, kindsAtWave, movePlayerTo, play, playWaveAt } from "./testGames";

const center = { x: 500, y: 850 };
const east = { x: 850, y: 850 };

const playWave = (wave: number) => playWaveAt(center, wave);

const bossKindsAtWave = (wave: number) => kindsAtWave(wave).filter((kind) => ENEMIES[kind].isBoss);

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
  test("take turns: the Baron Chicon at wave 5, the Brussels sprout at wave 10, both at wave 15, then again", () => {
    const bosses = [5, 10, 15, 20, 25, 30].map(bossKindsAtWave);

    expect(bosses).toEqual([["endive"], ["sprout"], ["sprout", "endive"], ["endive"], ["sprout"], ["sprout", "endive"]]);
  });

  test("the Baron Chicon comes with carrots, and tougher at his second visit", () => {
    const first = playWave(5).state.enemies;
    const second = playWave(20).state.enemies;

    expect(first.filter((enemy) => enemy.kind === "carrot")).toHaveLength(WAVES.boss.escortCarrots);
    expect(first[0].health).toBe(ENEMIES.endive.health);
    expect(second[0].health).toBe(4 * ENEMIES.endive.health);
  });
});

describe("the Baron Chicon's attacks", () => {
  test("throws a fan of seven bitter leaves toward the mascot", () => {
    const { state } = play(gameWithBaron(farEast), ENDIVE_FAN.cooldownTicks);

    const headings = new Set(state.enemyShots.map(({ velocity }) => (velocity.y / -velocity.x).toFixed(2)));
    expect(state.enemyShots.map((shot) => shot.kind)).toEqual(new Array(7).fill("bitterLeaf"));
    expect(state.enemyShots.every((shot) => shot.velocity.x < 0)).toBe(true);
    expect(headings).toEqual(new Set(["-0.48", "-0.32", "-0.16", "0.00", "0.16", "0.32", "0.48"]));
  });

  test("throws a fan at a mascot 1200 away, who still has the Baron on screen", () => {
    const farthestEast = { x: center.x + 1200, y: center.y };
    const game = gameWithBaron(farthestEast);
    const gameWithBaronReadyToFire = { ...game, enemies: [{ ...game.enemies[0], gunCooldownTicks: 1 }] };

    const { state } = play(gameWithBaronReadyToFire, 1);

    expect(state.enemyShots).toHaveLength(ENDIVE_FAN.count);
  });

  test("throws nothing off screen, even from a distance at which he throws on screen", () => {
    const offScreenNorthEast = { x: center.x + 700, y: center.y - 700 };
    const game = gameWithBaron(offScreenNorthEast);
    const gameWithBaronReadyToFire = { ...game, enemies: [{ ...game.enemies[0], gunCooldownTicks: 1 }] };

    const { state } = play(gameWithBaronReadyToFire, 1);

    expect(state.enemyShots).toEqual([]);
  });

  const { volleyGapTicks } = ENDIVE_FAN;
  const southEast = { x: farEast.x, y: center.y + 500 };

  // Le premier éventail vient de partir vers la mascotte, à l'ouest du Baron.
  const firstFanJustThrown = (): GameState => {
    const { state } = play(gameWithBaron(farEast), ENDIVE_FAN.cooldownTicks);

    return { ...state, enemyShots: [] };
  };

  test("aims the next fan of the salvo where the mascot stands by then", () => {
    const stepped = movePlayerTo(firstFanJustThrown(), southEast);

    const { state } = play(stepped, volleyGapTicks);

    const [, , , middleLeaf] = state.enemyShots;
    const [baron] = state.enemies;
    const toMascot = Math.atan2(southEast.y - baron.position.y, southEast.x - baron.position.x);
    expect(Math.atan2(middleLeaf.velocity.y, middleLeaf.velocity.x)).toBeCloseTo(toMascot, 1);
  });

  test("throws three fans in a salvo, even once the mascot no longer has the Baron on screen", () => {
    const farSouthWest = { x: 300, y: 1700 };
    const gone = movePlayerTo(firstFanJustThrown(), farSouthWest);

    const { events } = play(gone, 3 * volleyGapTicks);

    expect(events.filter((event) => event.type === "shotFired")).toHaveLength(2);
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

  // Un Baron qui ne charge pas lance ses trois éventails vers une mascotte que rien ne protège. Aucun décor n'arrête
  // les feuilles.
  const vitaminsAfterTheFans = (move: MoveDirection): number => {
    const inTheOpen = { x: 850, y: 950 };
    const game = addEnemy(gameWithPlayerAt(inTheOpen), "endive", { x: inTheOpen.x + 500, y: inTheOpen.y });
    const dash = { phase: "resting" as const, ticksLeft: 100_000, direction: { x: 1, y: 0 } };
    const readyToFire = { ...game, enemies: [{ ...game.enemies[0], dash, gunCooldownTicks: 1 }] };

    const playedTicks = 140;

    return play(readyToFire, playedTicks, { ...IDLE, move }).state.player.vitamins;
  };

  test("the fans hit a mascot that stands still", () => {
    expect(vitaminsAfterTheFans({ x: 0, y: 0 })).toBe(ENDIVE_LEAF.damage);
  });

  test("all three fans miss a mascot that steps aside and keeps walking", () => {
    expect(vitaminsAfterTheFans({ x: 0, y: 1 })).toBe(0);
  });

  test("finishes its salvo of fans before it prepares a charge", () => {
    const inRange = movePlayerTo(firstFanJustThrown(), { x: farEast.x - ENDIVE_CHARGE.range + 100, y: center.y });

    const duringSalvo = play(inRange, 2 * volleyGapTicks).state;
    const { state } = play(duringSalvo, 1);

    expect(duringSalvo.enemies[0].dash).toBeNull();
    expect(state.enemies[0].dash?.phase).toBe("windup");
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
