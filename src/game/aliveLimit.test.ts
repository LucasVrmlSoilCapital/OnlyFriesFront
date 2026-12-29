import { WAVES } from "./config";
import { createGame } from "./createGame";
import { play } from "./testGames";
import { WaitingEnemy } from "./state";

// La vague 31, toutes sortes d'ennemis comprises, dépasse deux fois la limite.
const crowdedWave = () => play({ ...createGame(1), waveNumber: 30 }, WAVES.pauseTicks);

describe("the limit of enemies alive at once", () => {
  test("a wave brings no more enemies than the limit, about forty", () => {
    const { state } = crowdedWave();

    expect(WAVES.aliveLimit).toBe(40);
    expect(state.enemies.length).toBe(WAVES.aliveLimit);
  });

  test("the enemies that did not fit arrive as places free up", () => {
    const full = crowdedWave().state;
    const tenBeaten = { ...full, enemies: full.enemies.slice(10) };

    const { state } = play(tenBeaten, 1);

    expect(state.enemies.length).toBe(WAVES.aliveLimit);
    expect(state.waveNumber).toBe(full.waveNumber);
  });

  test("a pea pod holds three places, those of its peas", () => {
    const pods: WaitingEnemy[] = new Array(20).fill({ kind: "peapod", health: 4 });
    const game = { ...createGame(1), waveNumber: 1, waitingEnemies: pods };

    const { state } = play(game, 1);

    expect(state.enemies).toHaveLength(13);
    expect(state.waitingEnemies).toHaveLength(7);
  });

  test("a boss that has to wait is announced when it arrives", () => {
    const full = crowdedWave().state;
    const bossWaveWhileFull = play({ ...full, waveNumber: 4, waitingEnemies: [], ticksBeforeNextWave: 1 }, 1);

    const { events } = play({ ...bossWaveWhileFull.state, enemies: [] }, 1);

    expect(bossWaveWhileFull.events.map((event) => event.type)).not.toContain("bossArrived");
    expect(events).toContainEqual({ type: "bossArrived", wave: 5 });
  });
});
