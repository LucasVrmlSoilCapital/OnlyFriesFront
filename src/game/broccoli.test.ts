import { ENEMIES } from "./config";
import { GameEvent, GameState } from "./state";
import { addEnemy, gameWithPlayerAt, movePlayerTo, play } from "./testGames";

const bintjeAt = { x: 900, y: 900 };
const THREE_SECONDS = 180;

// Un brocoli à l'est de la mascotte, sans vague à venir avant longtemps.
const gameWithBroccoliAt = (distance: number) =>
  addEnemy({ ...gameWithPlayerAt(bintjeAt), ticksBeforeNextWave: 10_000 }, "broccoli", { x: bintjeAt.x + distance, y: bintjeAt.y });

// La mascotte recule devant le brocoli et reste à 300 de lui : à portée, sans jamais le toucher.
const playKeepingAway = (start: GameState, ticks: number) => {
  let state = start;
  const events: GameEvent[] = [];

  for (let tick = 0; tick < ticks; tick++) {
    const [{ position }] = state.enemies;
    const result = play(movePlayerTo(state, { x: position.x - 300, y: position.y }), 1);
    state = result.state;
    events.push(...result.events);
  }

  return { state, events };
};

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

    expect(events.filter(({ type }) => type === "floretThrown")).toEqual([]);
  });

  test("a broccoli throws three florets in all", () => {
    const { events } = playKeepingAway(gameWithBroccoliAt(300), 4 * THREE_SECONDS);

    expect(events.filter(({ type }) => type === "floretThrown")).toHaveLength(3);
  });
});
