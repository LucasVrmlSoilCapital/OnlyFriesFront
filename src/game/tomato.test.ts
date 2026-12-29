import { KETCHUP, TOMATO_SEED } from "./config";
import { distanceBetween } from "./geometry";
import { Point } from "./state";
import { addEnemy, gameWithPlayerAt, kindsAtWave, IDLE, play } from "./testGames";

const center = { x: 500, y: 500 };

const beatTomatoAt = (position: Point, ticksAfter: number) => {
  const start = addEnemy(gameWithPlayerAt(center), "tomato", position);
  const weakened = { ...start, enemies: [{ ...start.enemies[0], health: KETCHUP.damage }] };
  const beaten = play(weakened, 1, { ...IDLE, shootAt: position });
  const ticksToHit = Math.ceil(distanceBetween(center, position) / KETCHUP.speed);

  return play(beaten.state, ticksToHit + ticksAfter);
};

describe("the tomato", () => {
  test("bursts into a ring of seeds when beaten", () => {
    const { state } = beatTomatoAt({ x: 700, y: 500 }, 0);

    expect(state.enemies).toEqual([]);
    expect(state.enemyShots).toHaveLength(8);
    expect(state.enemyShots.every((shot) => shot.kind === "seed")).toBe(true);
  });

  test("its seeds only fly a short way", () => {
    const { state } = beatTomatoAt({ x: 800, y: 500 }, TOMATO_SEED.reachTicks);

    expect(state.enemyShots).toEqual([]);
    expect(state.player.vitamins).toBe(0);
  });

  test("its seeds hit a mascot that beats it from too close", () => {
    const { state } = beatTomatoAt({ x: 600, y: 500 }, TOMATO_SEED.reachTicks);

    expect(state.player.vitamins).toBe(TOMATO_SEED.damage);
  });

  test("arrives at the fourth wave", () => {
    expect(kindsAtWave(3)).not.toContain("tomato");
    expect(kindsAtWave(4)).toContain("tomato");
  });
});
