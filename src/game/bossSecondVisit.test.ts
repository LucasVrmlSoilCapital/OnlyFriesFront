import { ENDIVE_FAN, ENDIVE_LEAF, WAVES } from "./config";
import { distanceBetween } from "./geometry";
import { BossKind, EnemyShot, GameState } from "./state";
import { addEnemy, gameWithPlayerAt, play } from "./testGames";

const center = { x: 500, y: 850 };
// Hors de portée de sa charge.
const farEast = { x: 1000, y: 850 };
const { shotSpeedFactor } = WAVES.boss.afterFirstRound;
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

describe("the Roi Chou from one visit to the next", () => {
  const salvoAtWave = (wave: number) => firstSalvo(gameWithBossAtWave("sprout", wave));

  test("bursts two rings at wave 10, three in the duo at wave 15 and four at wave 25", () => {
    const firstVisitSalvo = salvoAtWave(10);
    const duoSalvo = salvoAtWave(15);
    const secondVisitSalvo = salvoAtWave(25);

    expect(firstVisitSalvo).toHaveLength(2 * leavesPerRing);
    expect(duoSalvo).toHaveLength(3 * leavesPerRing);
    expect(secondVisitSalvo).toHaveLength(4 * leavesPerRing);
  });

  // Les directions de chaque anneau de la salve, quelle que soit leur vitesse.
  const ringHeadings = (wave: number): string[] => {
    const headings = salvoAtWave(wave).map(({ velocity }) => Math.atan2(velocity.y, velocity.x).toFixed(3));

    return Array.from({ length: headings.length / leavesPerRing }, (_, ring) =>
      headings.slice(leavesPerRing * ring, leavesPerRing * (ring + 1)).join(" "),
    );
  };

  test("still turns every other ring at wave 25", () => {
    const [first, second, third, fourth] = ringHeadings(25);

    expect(second).not.toEqual(first);
    expect(third).toEqual(first);
    expect(fourth).toEqual(second);
  });

  test("throws slower leaves at wave 10 than in the duo, and the fastest at wave 25", () => {
    const [firstVisitLeaf] = salvoAtWave(10);
    const [duoLeaf] = salvoAtWave(15);
    const [secondVisitLeaf] = salvoAtWave(25);

    expect(speedOf(firstVisitLeaf)).toBeCloseTo(5.5);
    expect(speedOf(duoLeaf)).toBeCloseTo(7);
    expect(speedOf(secondVisitLeaf)).toBeCloseTo(8.05);
  });
});

describe("the Baron Chicon at his second visit", () => {
  const salvoAtWave = (wave: number) => firstSalvo(gameWithBossAtWave("endive", wave));

  test("throws one more fan at wave 20 than at wave 5, with faster leaves", () => {
    const firstVisitSalvo = salvoAtWave(5);
    const secondVisitSalvo = salvoAtWave(20);

    expect(firstVisitSalvo).toHaveLength(ENDIVE_FAN.count * ENDIVE_FAN.volleys);
    expect(secondVisitSalvo).toHaveLength(ENDIVE_FAN.count * (ENDIVE_FAN.volleys + 1));
    expect(speedOf(secondVisitSalvo[0])).toBeCloseTo(ENDIVE_LEAF.speed * shotSpeedFactor);
  });
});
