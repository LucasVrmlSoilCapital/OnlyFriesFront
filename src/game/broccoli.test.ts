import { CORN_KERNEL, ENEMIES, PLAYER } from "./config";
import { distanceBetween } from "./geometry";
import { GameEvent, GameState } from "./state";
import { addEnemy, gameWithPlayerAt, movePlayerTo, play } from "./testGames";

const bintjeAt = { x: 900, y: 900 };
const THREE_SECONDS = 180;

// Un brocoli à l'est de la mascotte, sans vague à venir avant longtemps.
const gameWithBroccoliAt = (distance: number) =>
  addEnemy({ ...gameWithPlayerAt(bintjeAt), ticksBeforeNextWave: 10_000 }, "broccoli", { x: bintjeAt.x + distance, y: bintjeAt.y });

// La mascotte se tient à `distance` du brocoli, du côté ouest, et le suit ou recule pour y rester.
const playAtDistance = (start: GameState, ticks: number, distance: number) => {
  let state = start;
  const events: GameEvent[] = [];

  for (let tick = 0; tick < ticks; tick++) {
    const [{ position }] = state.enemies;
    const result = play(movePlayerTo(state, { x: position.x - distance, y: position.y }), 1);
    state = result.state;
    events.push(...result.events);
  }

  return { state, events };
};

// À portée, sans jamais le toucher.
const playKeepingAway = (start: GameState, ticks: number) => playAtDistance(start, ticks, 300);

const throwsOf = (events: GameEvent[]) => events.filter(({ type }) => type === "floretThrown");

const figuresOf = ({ enemies: [{ kind }] }: GameState) => {
  const { radius, speed } = ENEMIES[kind];

  return { radius, speed };
};

describe("the florets of a broccoli", () => {
  test("a broccoli within 450 of the mascot throws a floret straight at her after 3 s", () => {
    const game = gameWithBroccoliAt(440);

    const justBefore = play(game, THREE_SECONDS - 1).state;
    const { state } = play(justBefore, 1);

    expect(justBefore.enemyShots).toEqual([]);
    expect(state.enemyShots.map(({ kind, velocity }) => ({ kind, velocity }))).toEqual([{ kind: "floret", velocity: { x: -5, y: 0 } }]);
  });

  test("each throw leaves the broccoli thinner and faster, down to a bare stalk", () => {
    const whole = gameWithBroccoliAt(300);

    const afterOne = playKeepingAway(whole, THREE_SECONDS).state;
    const afterTwo = playKeepingAway(afterOne, THREE_SECONDS).state;
    const afterThree = playKeepingAway(afterTwo, THREE_SECONDS).state;

    expect([whole, afterOne, afterTwo, afterThree].map(figuresOf)).toEqual([
      { radius: 28, speed: 1 },
      { radius: 24, speed: 1.3 },
      { radius: 20, speed: 1.6 },
      { radius: 16, speed: 2.4 },
    ]);
  });

  test("a bare stalk throws nothing more", () => {
    const stalk = playKeepingAway(gameWithBroccoliAt(300), 3 * THREE_SECONDS).state;

    const { events } = playKeepingAway(stalk, 3 * THREE_SECONDS);

    expect(throwsOf(events)).toEqual([]);
  });

  test("a broccoli throws three florets in all", () => {
    const { events } = playKeepingAway(gameWithBroccoliAt(300), 4 * THREE_SECONDS);

    expect(throwsOf(events)).toHaveLength(3);
  });

  test("a broccoli more than 450 from the mascot throws nothing", () => {
    const { events } = playAtDistance(gameWithBroccoliAt(440), 2 * THREE_SECONDS, 460);

    expect(throwsOf(events)).toEqual([]);
  });

  test("a broccoli whose wait is over still takes 36 ticks to throw once the mascot comes within range", () => {
    const waiting = playAtDistance(gameWithBroccoliAt(440), 2 * THREE_SECONDS, 460).state;

    const justBefore = playKeepingAway(waiting, 35);
    const { events } = playKeepingAway(justBefore.state, 1);

    expect(throwsOf(justBefore.events)).toEqual([]);
    expect(throwsOf(events)).toHaveLength(1);
  });

  test("a floret has a radius of 14 and fills the vitamins as much as a kernel", () => {
    const touching = { id: 90, kind: "floret" as const, position: { x: 939, y: 900 }, velocity: { x: -5, y: 0 } };
    const missing = { ...touching, position: { x: 940, y: 900 } };

    const hit = play({ ...gameWithPlayerAt(bintjeAt), enemyShots: [touching] }, 1).state;
    const miss = play({ ...gameWithPlayerAt(bintjeAt), enemyShots: [missing] }, 1).state;

    expect(hit.player.vitamins).toBe(CORN_KERNEL.damage);
    expect(miss.player.vitamins).toBe(0);
  });
});

describe("a bare stalk at wave 20", () => {
  // La marche d'un tick d'un trognon à 300 de la mascotte, seul ou avec un ail à côté de lui.
  const stepOfStalk = ({ hasGarlic }: { hasGarlic: boolean }) => {
    const lateGame = { ...gameWithPlayerAt(bintjeAt), ticksBeforeNextWave: 10_000, waveNumber: 20 };
    const game = addEnemy(lateGame, "broccoliStalk", { x: 1200, y: 900 });
    const withGarlic = hasGarlic ? addEnemy(game, "garlic", { x: 1200, y: 760 }) : game;

    const { state } = play(withGarlic, 1);

    return distanceBetween(withGarlic.enemies[0].position, state.enemies[0].position);
  };

  test("walks slower than the mascot", () => {
    const step = stepOfStalk({ hasGarlic: false });

    expect(step).toBeCloseTo(3.6);
    expect(step).toBeLessThan(PLAYER.speed);
  });

  test("walks slower than the mascot next to a garlic too", () => {
    const step = stepOfStalk({ hasGarlic: true });

    expect(step).toBeCloseTo(3.9);
    expect(step).toBeLessThan(PLAYER.speed);
  });
});

describe("the life of a broccoli", () => {
  test("its life, its points and its contact damage are the same at every stage", () => {
    const stages = ["broccoli", "broccoliTwoFlorets", "broccoliCrownOnly", "broccoliStalk"] as const;

    const figures = stages.map((kind) => {
      const { health, points, contactDamage } = ENEMIES[kind];

      return { health, points, contactDamage };
    });

    expect(figures).toEqual(new Array(4).fill({ health: 6, points: 30, contactDamage: 25 }));
  });

  test("a broccoli hurt down to its last point of life still has its three florets to throw", () => {
    const whole = gameWithBroccoliAt(300);
    const hurt = { ...whole, enemies: [{ ...whole.enemies[0], health: 1 }] };

    const { state, events } = playKeepingAway(hurt, 4 * THREE_SECONDS);

    expect(throwsOf(events)).toHaveLength(3);
    expect(state.enemies[0].health).toBe(1);
  });
});
