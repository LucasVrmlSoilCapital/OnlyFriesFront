import { ENDIVE_FAN, ENDIVE_LEAF, SPROUT_LEAF, SPROUT_RING, WAVES } from "./config";
import { distanceBetween } from "./geometry";
import { BossKind, EnemyShot, GameState } from "./state";
import { addEnemy, gameWithPlayerAt, play } from "./testGames";

const center = { x: 500, y: 850 };
// Hors de portée de sa charge.
const farEast = { x: 1000, y: 850 };
const { addedVolleys, shotSpeedFactor } = WAVES.boss.afterFirstRound;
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

describe("the Roi Chou at his second visit", () => {
  const salvoAtWave = (wave: number) => firstSalvo(gameWithBossAtWave("sprout", wave));

  test("bursts one more ring at wave 20 than at wave 5", () => {
    const firstVisitSalvo = salvoAtWave(5);
    const secondVisitSalvo = salvoAtWave(20);

    expect(addedVolleys).toBe(1);
    expect(firstVisitSalvo).toHaveLength(leavesPerRing * SPROUT_RING.volleys);
    expect(secondVisitSalvo).toHaveLength(leavesPerRing * (SPROUT_RING.volleys + 1));
  });

  // Les directions de chaque anneau de la salve, quelle que soit leur vitesse.
  const ringHeadings = (wave: number): string[] => {
    const headings = salvoAtWave(wave).map(({ velocity }) => Math.atan2(velocity.y, velocity.x).toFixed(3));

    return Array.from({ length: headings.length / leavesPerRing }, (_, ring) =>
      headings.slice(leavesPerRing * ring, leavesPerRing * (ring + 1)).join(" "),
    );
  };

  test("still turns every other ring at wave 20", () => {
    const [first, second, third, fourth] = ringHeadings(20);

    expect(second).not.toEqual(first);
    expect(third).toEqual(first);
    expect(fourth).toEqual(second);
  });

  test("throws his leaves faster at wave 20", () => {
    const [firstVisitLeaf] = salvoAtWave(5);
    const [secondVisitLeaf] = salvoAtWave(20);

    expect(speedOf(firstVisitLeaf)).toBeCloseTo(SPROUT_LEAF.speed);
    expect(speedOf(secondVisitLeaf)).toBeCloseTo(SPROUT_LEAF.speed * shotSpeedFactor);
    expect(shotSpeedFactor).toBeGreaterThan(1);
  });
});

describe("the Baron Chicon at his second visit", () => {
  const salvoAtWave = (wave: number) => firstSalvo(gameWithBossAtWave("endive", wave));

  test("throws one more fan at wave 25 than at wave 10, with faster leaves", () => {
    const firstVisitSalvo = salvoAtWave(10);
    const secondVisitSalvo = salvoAtWave(25);

    expect(firstVisitSalvo).toHaveLength(ENDIVE_FAN.count * ENDIVE_FAN.volleys);
    expect(secondVisitSalvo).toHaveLength(ENDIVE_FAN.count * (ENDIVE_FAN.volleys + 1));
    expect(speedOf(secondVisitSalvo[0])).toBeCloseTo(ENDIVE_LEAF.speed * shotSpeedFactor);
  });
});
