import { CORN_KERNEL, ENEMIES, MAP, PLAYER } from "./config";
import { distanceBetween } from "./geometry";
import { GameEvent, GameState, Point } from "./state";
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

const farFromTheShot = { x: 900, y: 500 };
// Un tir qui vise à 300 couvre ces 300 par pas de 5, soit 60 pas. Il fait le premier dès le tick du tir.
const TICKS_FROM_THROW_TO_BURST = 59;

// Le brocoli marche d'un pas avant de tirer : son tir part à 300 de la mascotte, qui s'en va ensuite en `playerPosition`.
const thrownThenPlayerAt = (kind: "broccoli" | "broccoliTwoFlorets" | "broccoliCrownOnly", playerPosition: Point) => {
  const game = addEnemy(gameWithPlayerAt(bintjeAt), kind, { x: bintjeAt.x + 300 + ENEMIES[kind].speed, y: bintjeAt.y });
  const ready = { ...game, enemies: [{ ...game.enemies[0], gunCooldownTicks: 1 }] };

  return movePlayerTo(play(ready, 1).state, playerPosition);
};

const rounded = ({ x, y }: Point) => `${Math.round(x)} ${Math.round(y)}`;

// Les petits fleurons d'un fleuron ou d'une couronne qui vient d'éclater, la mascotte hors de leur route, sans brocoli ni
// vague pour tirer encore.
const smallFloretsInFlight = (kind: "broccoli" | "broccoliCrownOnly") => {
  const burst = play(thrownThenPlayerAt(kind, farFromTheShot), TICKS_FROM_THROW_TO_BURST).state;

  return { ...movePlayerTo(burst, { x: 100, y: 1900 }), enemies: [], ticksBeforeNextWave: 10_000 };
};

const positionsOfSouthboundSmallFlorets = ({ enemyShots }: GameState) =>
  enemyShots.filter(({ velocity }) => rounded(velocity) === "0 5").map(({ position }) => rounded(position));

describe("the florets of a broccoli", () => {
  test("a broccoli within 520 of the mascot throws a floret straight at her after 3 s", () => {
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

  test("a broccoli throws at a mascot who stays 510 away, just inside its range of 520", () => {
    const { events } = playAtDistance(gameWithBroccoliAt(510), THREE_SECONDS, 510);

    expect(throwsOf(events)).toHaveLength(1);
  });

  test("a broccoli more than 520 from the mascot throws nothing", () => {
    const { events } = playAtDistance(gameWithBroccoliAt(510), 2 * THREE_SECONDS, 530);

    expect(throwsOf(events)).toEqual([]);
  });

  test("a broccoli whose wait is over still takes 36 ticks to throw once the mascot comes within range", () => {
    const waiting = playAtDistance(gameWithBroccoliAt(510), 2 * THREE_SECONDS, 530).state;

    const justBefore = playKeepingAway(waiting, 35);
    const { events } = playKeepingAway(justBefore.state, 1);

    expect(throwsOf(justBefore.events)).toEqual([]);
    expect(throwsOf(events)).toHaveLength(1);
  });

  test("a floret has a radius of 14 and fills the vitamins as much as a kernel", () => {
    const floretInReach = { id: 90, kind: "floret" as const, position: { x: 939, y: 900 }, velocity: { x: -5, y: 0 } };
    const floretOutOfReach = { ...floretInReach, position: { x: 940, y: 900 } };

    const hit = play({ ...gameWithPlayerAt(bintjeAt), enemyShots: [floretInReach] }, 1).state;
    const miss = play({ ...gameWithPlayerAt(bintjeAt), enemyShots: [floretOutOfReach] }, 1).state;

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

describe("the burst of a floret", () => {
  test.each([
    { floret: "first", kind: "broccoli" },
    { floret: "second", kind: "broccoliTwoFlorets" },
  ] as const)("the $floret floret bursts where the broccoli aimed into a ring of four small florets", ({ kind }) => {
    const thrown = thrownThenPlayerAt(kind, farFromTheShot);

    const justBefore = play(thrown, TICKS_FROM_THROW_TO_BURST - 1).state;
    const { state, events } = play(justBefore, 1);

    expect(justBefore.enemyShots.map((shot) => shot.kind)).toEqual(["floret"]);
    expect(state.enemyShots.map((shot) => shot.kind)).toEqual(new Array(4).fill("smallFloret"));
    expect(state.enemyShots.map((shot) => rounded(shot.position))).toEqual(new Array(4).fill("900 900"));
    // Quatre directions à 90 degrés l'une de l'autre, à 45 degrés du vol du fleuron, à sa vitesse.
    expect(state.enemyShots.map((shot) => rounded(shot.velocity)).sort()).toEqual(["4 4", "-4 4", "4 -4", "-4 -4"].sort());
    expect(events).toContainEqual({ type: "shotBurst", position: state.enemyShots[0].position });
  });

  test("a small floret of a burst floret is still in flight 1000 from its burst", () => {
    // Le morceau parti vers le nord-est ne rencontre aucun décor avant 1000.
    const { state } = play(smallFloretsInFlight("broccoli"), 200);

    const distancesFromBurst = state.enemyShots.map(({ position }) => Math.round(distanceBetween(position, bintjeAt)));
    expect(distancesFromBurst).toContain(1000);
  });

  test("a floret that hits the mascot on its way does not burst", () => {
    const thrown = thrownThenPlayerAt("broccoli", { x: 1050, y: 900 });

    const { state } = play(thrown, TICKS_FROM_THROW_TO_BURST);

    expect(state.player.vitamins).toBe(CORN_KERNEL.damage);
    expect(state.enemyShots).toEqual([]);
  });

  test("a floret that hits a prop as it reaches the aimed point does not burst", () => {
    const barrel = MAP.props[0];
    const floret = { id: 90, kind: "floret" as const, position: { x: barrel.position.x + 5, y: barrel.position.y }, velocity: { x: -5, y: 0 }, ticksLeft: 1 };

    const { state } = play({ ...gameWithPlayerAt(farFromTheShot), enemyShots: [floret] }, 1);

    expect(state.enemyShots).toEqual([]);
  });

  test("a floret that leaves the map as it reaches the aimed point does not burst", () => {
    const floret = { id: 90, kind: "floret" as const, position: { x: 3, y: 500 }, velocity: { x: -5, y: 0 }, ticksLeft: 1 };

    const { state } = play({ ...gameWithPlayerAt(farFromTheShot), enemyShots: [floret] }, 1);

    expect(state.enemyShots).toEqual([]);
  });
});

describe("the crown of a broccoli", () => {
  test("the third throw is a crown, which bursts where the broccoli aimed into a ring of eight small florets", () => {
    const thrown = thrownThenPlayerAt("broccoliCrownOnly", farFromTheShot);

    const justBefore = play(thrown, TICKS_FROM_THROW_TO_BURST - 1).state;
    const { state, events } = play(justBefore, 1);

    expect(justBefore.enemyShots.map((shot) => shot.kind)).toEqual(["crown"]);
    expect(state.enemyShots.map((shot) => shot.kind)).toEqual(new Array(8).fill("smallFloret"));
    expect(state.enemyShots.map((shot) => rounded(shot.position))).toEqual(new Array(8).fill("900 900"));
    // Huit directions à 45 degrés l'une de l'autre, à la vitesse de la couronne.
    expect(state.enemyShots.map((shot) => rounded(shot.velocity)).sort()).toEqual(
      ["5 0", "-5 0", "0 5", "0 -5", "4 4", "-4 4", "4 -4", "-4 -4"].sort(),
    );
    expect(events).toContainEqual({ type: "shotBurst", position: state.enemyShots[0].position });
  });

  test("a small floret that meets no prop flies until it leaves the map", () => {
    // Le morceau parti vers le sud vole 1100 jusqu'au bord de la carte.
    const almostOut = play(smallFloretsInFlight("broccoliCrownOnly"), 219).state;
    const { state } = play(almostOut, 2);

    expect(positionsOfSouthboundSmallFlorets(almostOut)).toEqual(["900 1995"]);
    expect(positionsOfSouthboundSmallFlorets(state)).toEqual([]);
  });

  test("a small floret hits the mascot 600 from its burst", () => {
    const westOfTheBurst = { x: 300, y: 900 };
    const game = movePlayerTo(smallFloretsInFlight("broccoliCrownOnly"), westOfTheBurst);

    const { state } = play(game, 120);

    expect(state.player.vitamins).toBe(CORN_KERNEL.damage / 2);
  });

  test("a crown that hits the mascot on its way does not burst", () => {
    const thrown = thrownThenPlayerAt("broccoliCrownOnly", { x: 1050, y: 900 });

    const { state } = play(thrown, TICKS_FROM_THROW_TO_BURST);

    expect(state.player.vitamins).toBe(CORN_KERNEL.damage);
    expect(state.enemyShots).toEqual([]);
  });

  test("a crown has a radius of 22", () => {
    const crownInReach = { id: 90, kind: "crown" as const, position: { x: 947, y: 900 }, velocity: { x: -5, y: 0 } };
    const crownOutOfReach = { ...crownInReach, position: { x: 948, y: 900 } };

    const hit = play({ ...gameWithPlayerAt(bintjeAt), enemyShots: [crownInReach] }, 1).state;
    const miss = play({ ...gameWithPlayerAt(bintjeAt), enemyShots: [crownOutOfReach] }, 1).state;

    expect(hit.player.vitamins).toBe(CORN_KERNEL.damage);
    expect(miss.player.vitamins).toBe(0);
  });

  test("a small floret has a radius of 9", () => {
    const smallFloretInReach = { id: 90, kind: "smallFloret" as const, position: { x: 934, y: 900 }, velocity: { x: -5, y: 0 } };
    const smallFloretOutOfReach = { ...smallFloretInReach, position: { x: 935, y: 900 } };

    const hit = play({ ...gameWithPlayerAt(bintjeAt), enemyShots: [smallFloretInReach] }, 1).state;
    const miss = play({ ...gameWithPlayerAt(bintjeAt), enemyShots: [smallFloretOutOfReach] }, 1).state;

    expect(hit.player.vitamins).toBe(CORN_KERNEL.damage / 2);
    expect(miss.player.vitamins).toBe(0);
  });

  test("a small floret fills half the vitamins of a floret", () => {
    const smallFloret = { id: 90, kind: "smallFloret" as const, position: { x: 920, y: 900 }, velocity: { x: -5, y: 0 } };

    const { state } = play({ ...gameWithPlayerAt(bintjeAt), enemyShots: [smallFloret] }, 1);

    expect(state.player.vitamins).toBe(CORN_KERNEL.damage / 2);
  });
});
