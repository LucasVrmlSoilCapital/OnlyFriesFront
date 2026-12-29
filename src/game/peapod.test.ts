import { ENEMIES, KETCHUP } from "./config";
import { distanceBetween } from "./geometry";
import { addEnemy, gameWithPlayerAt, kindsAtWave, IDLE, play } from "./testGames";

const center = { x: 500, y: 500 };
const east = { x: 800, y: 500 };

const beatPeaPod = () => {
  const start = addEnemy(gameWithPlayerAt(center), "peapod", east);
  const weakened = { ...start, ticksBeforeNextWave: 1000, enemies: [{ ...start.enemies[0], health: KETCHUP.damage }] };

  const fired = play(weakened, 1, { ...IDLE, shootAt: east });

  return play(fired.state, 30);
};

describe("the pea pod", () => {
  test("splits into three peas when beaten", () => {
    const { state } = beatPeaPod();

    expect(state.enemies.map((enemy) => enemy.kind)).toEqual(["pea", "pea", "pea"]);
    expect(state.cholesterolScore).toBe(ENEMIES.peapod.points);
  });

  test("its peas are fast and weak", () => {
    expect(ENEMIES.pea.speed).toBeGreaterThan(ENEMIES.peapod.speed);
    expect(ENEMIES.pea.health).toBe(KETCHUP.damage);
  });

  test("its peas come out apart from each other", () => {
    const start = addEnemy(gameWithPlayerAt(center), "peapod", east);
    const beaten = { ...start, enemies: [{ ...start.enemies[0], health: 0 }] };

    const { state } = play(beaten, 1);

    const [first, second, third] = state.enemies.map((enemy) => enemy.position);
    const gaps = [distanceBetween(first, second), distanceBetween(second, third), distanceBetween(first, third)];
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(2 * ENEMIES.pea.radius);
  });

  test("arrives at the sixth wave, without loose peas", () => {
    expect(kindsAtWave(4)).not.toContain("peapod");
    expect(kindsAtWave(6)).toContain("peapod");
    expect(kindsAtWave(6)).not.toContain("pea");
  });
});
