import { ENEMIES, ONION_CLOUD, ONION_LAYERS } from "./config";
import { GameState } from "./state";
import { addEnemy, gameWithPlayerAt, play } from "./testGames";

const center = { x: 500, y: 500 };
const east = { x: 900, y: 500 };
const layerHealth = ENEMIES.onion.health / ONION_LAYERS.count;

const gameWithOnionAt = (health: number): GameState => {
  const start = addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "onion", east);

  return { ...start, enemies: [{ ...start.enemies[0], health }] };
};

describe("the onion's crying cloud", () => {
  test("appears where an onion stands when it loses a layer", () => {
    const game = gameWithOnionAt(2 * layerHealth);

    const { state } = play(game, 1);

    expect(state.onionClouds).toEqual([expect.objectContaining({ position: state.enemies[0].position, ticksLeft: ONION_CLOUD.ticks })]);
  });

  test("appears where an onion dies", () => {
    const start = gameWithOnionAt(layerHealth);
    const onItsLastLayer = play(start, 1).state;
    const dying = { ...onItsLastLayer, onionClouds: [], enemies: [{ ...onItsLastLayer.enemies[0], health: 0 }] };

    const { state } = play(dying, 1);

    expect(state.enemies).toEqual([]);
    expect(state.onionClouds).toHaveLength(1);
  });

  test("appears once for each layer lost", () => {
    const game = gameWithOnionAt(2 * layerHealth);

    const { state } = play(game, 30);

    expect(state.onionClouds).toHaveLength(1);
  });

  test("is gone once its time is over", () => {
    const born = play(gameWithOnionAt(2 * layerHealth), 1).state;

    const beforeTheEnd = play(born, ONION_CLOUD.ticks - 1).state;
    const atTheEnd = play(beforeTheEnd, 1).state;

    expect(beforeTheEnd.onionClouds).toHaveLength(1);
    expect(atTheEnd.onionClouds).toEqual([]);
  });
});
