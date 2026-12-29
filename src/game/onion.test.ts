import { ENEMIES, ONION_LAYERS } from "./config";
import { addEnemy, gameWithPlayerAt, kindsAtWave, play } from "./testGames";

const center = { x: 500, y: 500 };
const east = { x: 900, y: 500 };

const walkedByOnionWith = (health: number) => {
  const start = addEnemy({ ...gameWithPlayerAt(center), ticksBeforeNextWave: 10_000 }, "onion", east);
  const wounded = { ...start, enemies: [{ ...start.enemies[0], health }] };

  const { state } = play(wounded, 30);

  return east.x - state.enemies[0].position.x;
};

describe("the onion", () => {
  const layerHealth = ENEMIES.onion.health / ONION_LAYERS.count;
  const walkWithAllLayers = 30 * ENEMIES.onion.speed;
  const extraWalkPerLostLayer = 30 * ONION_LAYERS.addedSpeed;

  test("walks slowly while its first layer holds", () => {
    expect(walkedByOnionWith(ENEMIES.onion.health - layerHealth + 1)).toBeCloseTo(walkWithAllLayers);
  });

  test("walks faster each time it loses a layer", () => {
    expect(walkedByOnionWith(2 * layerHealth)).toBeCloseTo(walkWithAllLayers + extraWalkPerLostLayer);
    expect(walkedByOnionWith(layerHealth)).toBeCloseTo(walkWithAllLayers + 2 * extraWalkPerLostLayer);
  });

  test("arrives at the eighth wave", () => {
    expect(kindsAtWave(7)).not.toContain("onion");
    expect(kindsAtWave(8)).toContain("onion");
  });
});
