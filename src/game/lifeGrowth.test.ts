import { WAVES } from "./config";
import { createGame } from "./createGame";
import { EnemyKind } from "./state";
import { addEnemy, gameWithPlayerAt, play } from "./testGames";

// La vie de chaque ennemi de cette sorte à cette vague.
const livesAtWave = (wave: number, kind: EnemyKind) => {
  const game = { ...createGame(1), waveNumber: wave - 1 };

  return play(game, WAVES.pauseTicks)
    .state.enemies.filter((enemy) => enemy.kind === kind)
    .map((enemy) => enemy.health);
};

describe("the life of the enemies", () => {
  test("grows with the waves", () => {
    const early = livesAtWave(2, "broccoli");
    const late = livesAtWave(11, "broccoli");

    expect(new Set(early)).toEqual(new Set([6]));
    expect(new Set(late)).toEqual(new Set([7]));
  });

  test("grows for the peas of a late pod too", () => {
    const start = addEnemy({ ...gameWithPlayerAt({ x: 500, y: 500 }), waveNumber: 51 }, "peapod", { x: 800, y: 500 });
    const beaten = { ...start, enemies: [{ ...start.enemies[0], health: 0 }] };

    const { state } = play(beaten, 1);

    expect(state.enemies.map((enemy) => enemy.health)).toEqual([2, 2, 2]);
  });
});
