import { ENDIVE_FAN } from "./config";
import { distanceBetween } from "./geometry";
import { BossKind, EnemyShot, GameState } from "./state";
import { addEnemy, gameWithPlayerAt, play } from "./testGames";

const center = { x: 500, y: 850 };
// Hors de portée de sa charge.
const farEast = { x: 1000, y: 850 };
const leavesPerRing = 16;

// Le boss cloué au sol, qui ne charge pas, face à une mascotte qui ne craint rien.
const gameWithBossAtWave = (kind: BossKind, waveNumber: number): GameState => {
  const start = gameWithPlayerAt(center);
  const player = { ...start.player, protectedTicks: 100_000 };
  const game = addEnemy({ ...start, player, waveNumber }, kind, farEast);

  const dash = { phase: "resting" as const, ticksLeft: 100_000, direction: { x: 1, y: 0 } };

  return { ...game, enemies: [{ ...game.enemies[0], jump: null, dash }] };
};

// Les projectiles de la première salve du boss.
const firstSalvo = (start: GameState): EnemyShot[] => {
  const shots = new Map<number, EnemyShot>();
  let game = start;
  while (game.enemies[0].salvosFired === 0) {
    game = play(game, 1).state;
    game.enemyShots.forEach((shot) => shots.set(shot.id, shot));
  }

  return Array.from(shots.values());
};

const speedOf = ({ velocity }: EnemyShot): number => distanceBetween({ x: 0, y: 0 }, velocity);

describe("the Roi Chou from one visit alone to the next", () => {
  const salvoAtWave = (wave: number) => firstSalvo(gameWithBossAtWave("sprout", wave));

  test("bursts two rings at wave 10, three at wave 25 and four at wave 40", () => {
    const firstVisitSalvo = salvoAtWave(10);
    const secondVisitSalvo = salvoAtWave(25);
    const thirdVisitSalvo = salvoAtWave(40);

    expect(firstVisitSalvo).toHaveLength(2 * leavesPerRing);
    expect(secondVisitSalvo).toHaveLength(3 * leavesPerRing);
    expect(thirdVisitSalvo).toHaveLength(4 * leavesPerRing);
  });

  test("throws its leaves 15% faster at each visit", () => {
    const [firstVisitLeaf] = salvoAtWave(10);
    const [secondVisitLeaf] = salvoAtWave(25);
    const [thirdVisitLeaf] = salvoAtWave(40);

    expect(speedOf(firstVisitLeaf)).toBeCloseTo(5.5);
    expect(speedOf(secondVisitLeaf)).toBeCloseTo(6.325);
    expect(speedOf(thirdVisitLeaf)).toBeCloseTo(7.274);
  });

  // Les directions de chaque anneau de la salve, quelle que soit leur vitesse.
  const ringHeadings = (wave: number): string[] => {
    const headings = salvoAtWave(wave).map(({ velocity }) => Math.atan2(velocity.y, velocity.x).toFixed(3));

    return Array.from({ length: headings.length / leavesPerRing }, (_, ring) =>
      headings.slice(leavesPerRing * ring, leavesPerRing * (ring + 1)).join(" "),
    );
  };

  test("still turns every other ring at wave 40", () => {
    const [first, second, third, fourth] = ringHeadings(40);

    expect(second).not.toEqual(first);
    expect(third).toEqual(first);
    expect(fourth).toEqual(second);
  });
});

describe("the Baron Chicon from one visit alone to the next", () => {
  const salvoAtWave = (wave: number) => firstSalvo(gameWithBossAtWave("endive", wave));

  test("throws three fans at wave 5, four at wave 20 and five at wave 35", () => {
    const firstVisitSalvo = salvoAtWave(5);
    const secondVisitSalvo = salvoAtWave(20);
    const thirdVisitSalvo = salvoAtWave(35);

    expect(firstVisitSalvo).toHaveLength(3 * ENDIVE_FAN.count);
    expect(secondVisitSalvo).toHaveLength(4 * ENDIVE_FAN.count);
    expect(thirdVisitSalvo).toHaveLength(5 * ENDIVE_FAN.count);
  });

  test("throws its leaves 15% faster at each visit", () => {
    const [firstVisitLeaf] = salvoAtWave(5);
    const [secondVisitLeaf] = salvoAtWave(20);
    const [thirdVisitLeaf] = salvoAtWave(35);

    expect(speedOf(firstVisitLeaf)).toBeCloseTo(7);
    expect(speedOf(secondVisitLeaf)).toBeCloseTo(8.05);
    expect(speedOf(thirdVisitLeaf)).toBeCloseTo(9.258);
  });
});

describe("the two bosses of the duo from one visit to the next", () => {
  const ringsAtWave = (wave: number) => firstSalvo(gameWithBossAtWave("sprout", wave));
  const fansAtWave = (wave: number) => firstSalvo(gameWithBossAtWave("endive", wave));

  test("throw three rings and three fans at speed 7 at wave 15", () => {
    const rings = ringsAtWave(15);
    const fans = fansAtWave(15);

    expect(rings).toHaveLength(3 * leavesPerRing);
    expect(fans).toHaveLength(3 * ENDIVE_FAN.count);
    expect(speedOf(rings[0])).toBeCloseTo(7);
    expect(speedOf(fans[0])).toBeCloseTo(7);
  });

  test("throw four rings and four fans at speed 8.05 at wave 30", () => {
    const rings = ringsAtWave(30);
    const fans = fansAtWave(30);

    expect(rings).toHaveLength(4 * leavesPerRing);
    expect(fans).toHaveLength(4 * ENDIVE_FAN.count);
    expect(speedOf(rings[0])).toBeCloseTo(8.05);
    expect(speedOf(fans[0])).toBeCloseTo(8.05);
  });

  test("throw no more rings or fans, and no faster leaves, after wave 30", () => {
    const rings = ringsAtWave(45);
    const fans = fansAtWave(45);

    expect(rings).toHaveLength(4 * leavesPerRing);
    expect(fans).toHaveLength(4 * ENDIVE_FAN.count);
    expect(speedOf(rings[0])).toBeCloseTo(8.05);
    expect(speedOf(fans[0])).toBeCloseTo(8.05);
  });
});
