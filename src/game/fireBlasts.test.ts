import { CHILI_DASH, CORN_KERNEL, ENDIVE_CHARGE, FIRE_BLAST, PLAYER, TICKS_PER_SECOND } from "./config";
import { GameState, Point, StepResult } from "./state";
import { addEnemy, gameWithEnemyAtDistance, gameWithPlayerAt, IDLE, movePlayerTo, play } from "./testGames";

const center = { x: 500, y: 500 };
const dashEndX = center.x + CHILI_DASH.range - 20 - CHILI_DASH.dashTicks * CHILI_DASH.dashSpeed;

/** Un piment à un tick de la fin de sa charge vers l'ouest, qui a manqué la mascotte, écartée au sud. */
const gameBeforeDashEnd = (): GameState => {
  const facingChili = gameWithEnemyAtDistance("chili", { playerAt: center, distance: CHILI_DASH.range - 20 });
  const windingUp = play(facingChili, CHILI_DASH.windupTicks).state;
  const steppedAside = movePlayerTo(windingUp, { x: center.x, y: 900 });

  return play(steppedAside, CHILI_DASH.dashTicks - 1).state;
};

describe("the blast at the end of the chili's dash", () => {
  test("lights around the chili where its dash ends, at once", () => {
    const dashing = gameBeforeDashEnd();

    const { state } = play(dashing, 1);

    expect(dashing.fireBlasts).toEqual([]);
    expect(state.fireBlasts.map((blast) => blast.position)).toEqual([{ x: dashEndX, y: center.y }]);
    expect(state.fireBlasts[0].ticksLeft).toBe(FIRE_BLAST.burnTicks);
  });

  test("is announced once, where it lights", () => {
    const dashing = gameBeforeDashEnd();

    const { events } = play(dashing, CHILI_DASH.restTicks);

    expect(events.filter((event) => event.type === "fireBlastLit")).toEqual([{ type: "fireBlastLit", position: { x: dashEndX, y: center.y } }]);
  });

  test("burns for 2 s, then goes out", () => {
    const lit = play(gameBeforeDashEnd(), 1).state;
    const stillBurning = play(lit, 2 * TICKS_PER_SECOND - 1).state;

    const { state } = play(stillBurning, 1);

    expect(stillBurning.fireBlasts.map((blast) => blast.id)).toEqual(lit.fireBlasts.map((blast) => blast.id));
    expect(state.fireBlasts).toEqual([]);
  });

  test("is not lit by the Baron's charge", () => {
    const facingBaron = gameWithEnemyAtDistance("endive", { playerAt: center, distance: CHILI_DASH.range - 20 });

    const { state } = play(facingBaron, ENDIVE_CHARGE.windupTicks + ENDIVE_CHARGE.dashTicks);

    expect(state.enemies[0].dash).toMatchObject({ phase: "dashing", ticksLeft: 1 });
    expect(state.fireBlasts).toEqual([]);
  });
});

/** La mascotte au centre, sur un rond de feu neuf à chacun de ces endroits. */
const gameWithBlastsAt = (positions: Point[]): GameState => {
  const fireBlasts = positions.map((position, index) => ({ id: 100 + index, position, ticksLeft: 2 * TICKS_PER_SECOND }));

  return { ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000, fireBlasts };
};

describe("Bintje in a blast", () => {
  test("gains 10 vitamins each second, as far as 140 from its middle, plus her own radius", () => {
    const atEdge = { x: center.x + 140 + PLAYER.radius - 1, y: center.y };

    const { state } = play(gameWithBlastsAt([atEdge]), TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(10);
  });

  test("is not hurt beside it", () => {
    const beside = { x: center.x + FIRE_BLAST.radius + PLAYER.radius + 1, y: center.y };

    const { state } = play(gameWithBlastsAt([beside]), TICKS_PER_SECOND);

    expect(state.player.vitamins).toBe(0);
  });
});

test("Bintje gains no more vitamins on a blast and a trail of fire than on a blast alone", () => {
  const onBlast = gameWithBlastsAt([center]);
  const onBlastAndTrail = { ...onBlast, trailFlames: [{ id: 200, position: center, ticksLeft: 2 * TICKS_PER_SECOND }] };

  const { state } = play(onBlastAndTrail, TICKS_PER_SECOND);

  expect(state.player.vitamins).toBe(10);
});

test("a blast changes nothing for the vegetables, their shots, Bintje's shots or her burgers", () => {
  const kernel = { id: 90, kind: "kernel" as const, position: { x: 900, y: 500 }, velocity: { x: -CORN_KERNEL.speed, y: 0 } };
  const gameWithChili = addEnemy(gameWithBlastsAt([]), "chili", { x: 900, y: 500 });
  // Assez de vie pour rester là jusqu'à la fin du test.
  const withoutBlast = { ...gameWithChili, enemies: [{ ...gameWithChili.enemies[0], health: 1000 }], enemyShots: [kernel] };
  const withBlasts = { ...withoutBlast, fireBlasts: gameWithBlastsAt([center, { x: 700, y: 500 }, { x: 900, y: 500 }]).fireBlasts };
  const input = { ...IDLE, shootAt: { x: 700, y: 500 }, throwAt: { x: 700, y: 500 } };

  const playedWithoutBlast = play(withoutBlast, TICKS_PER_SECOND, input);
  const playedWithBlasts = play(withBlasts, TICKS_PER_SECOND, input);

  // Les deux parties se comparent sans ce que les ronds de feu changent : eux-mêmes et les vitamines de la mascotte.
  const stateWithoutBlastsAndVitamins = ({ state }: StepResult) => ({ ...state, fireBlasts: [], player: { ...state.player, vitamins: 0 } });
  expect(stateWithoutBlastsAndVitamins(playedWithBlasts)).toEqual(stateWithoutBlastsAndVitamins(playedWithoutBlast));
  expect(playedWithBlasts.events).toEqual(playedWithoutBlast.events);
});
