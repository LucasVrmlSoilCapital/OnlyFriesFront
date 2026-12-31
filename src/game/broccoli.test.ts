import { addEnemy, gameWithPlayerAt, play } from "./testGames";

const bintjeAt = { x: 900, y: 900 };
const THREE_SECONDS = 180;

// Un brocoli à l'est de la mascotte, sans vague à venir avant longtemps.
const gameWithBroccoliAt = (distance: number) =>
  addEnemy({ ...gameWithPlayerAt(bintjeAt), ticksBeforeNextWave: 10_000 }, "broccoli", { x: bintjeAt.x + distance, y: bintjeAt.y });

describe("the florets of a broccoli", () => {
  test("a broccoli within 450 of the mascot throws a floret straight at her after 3 s", () => {
    const game = gameWithBroccoliAt(440);

    const justBefore = play(game, THREE_SECONDS - 1).state;
    const { state } = play(justBefore, 1);

    expect(justBefore.enemyShots).toEqual([]);
    expect(state.enemyShots.map(({ kind, velocity }) => ({ kind, velocity }))).toEqual([{ kind: "floret", velocity: { x: -5, y: 0 } }]);
  });
});
