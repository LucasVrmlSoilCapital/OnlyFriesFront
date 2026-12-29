import { BOOSTS, ENEMIES, KETCHUP } from "./config";
import { GameEvent } from "./state";
import { addDrop, addEnemy, gameWithPlayerAt, IDLE, play } from "./testGames";

const center = { x: 500, y: 500 };
const farWest = { x: 50, y: 500 };

describe("mayonnaise", () => {
  test("picking up mayonnaise slows the enemies", () => {
    let game = addDrop(gameWithPlayerAt(center), "mayo", center);
    game = addEnemy(game, "carrot", farWest);
    const picked = play(game, 1);
    const [before] = picked.state.enemies;

    const { state } = play(picked.state, 10);

    const slowedSpeed = ENEMIES.carrot.speed * BOOSTS.mayo.enemySpeedFactor;
    expect(state.enemies[0].position.x).toBeCloseTo(before.position.x + 10 * slowedSpeed);
    expect(slowedSpeed).toBeLessThan(ENEMIES.carrot.speed);
  });

  test("the mayonnaise wears off after its duration", () => {
    const picked = play(addDrop(gameWithPlayerAt(center), "mayo", center), 1);
    const wornOff = play(picked.state, BOOSTS.mayo.ticks);
    const game = addEnemy({ ...wornOff.state, enemies: [] }, "carrot", farWest);

    const { state } = play(game, 10);

    expect(wornOff.state.boostTicks.mayo).toBe(0);
    expect(state.enemies[0].position.x).toBeCloseTo(farWest.x + 10 * ENEMIES.carrot.speed);
  });
});

describe("samurai sauce", () => {
  const trigger = { ...IDLE, shootAt: { x: 800, y: 500 } };
  const shotsFired = (events: GameEvent[]) => events.filter((event) => event.type === "shotFired").length;

  test("picking up samurai sauce speeds up the shots", () => {
    const picked = play(addDrop(gameWithPlayerAt(center), "samurai", center), 1);

    const { events } = play(picked.state, 3 * BOOSTS.samurai.cooldownTicks, trigger);

    expect(shotsFired(events)).toBe(3);
    expect(BOOSTS.samurai.cooldownTicks).toBeLessThan(KETCHUP.cooldownTicks);
  });

  test("the samurai sauce wears off after its duration", () => {
    const picked = play(addDrop(gameWithPlayerAt(center), "samurai", center), 1);
    const wornOff = play(picked.state, BOOSTS.samurai.ticks);

    const { events } = play(wornOff.state, 3 * KETCHUP.cooldownTicks, trigger);

    expect(shotsFired(events)).toBe(3);
  });

  test("picking up a boost again starts its duration over, without adding up", () => {
    const picked = play(addDrop(gameWithPlayerAt(center), "samurai", center), 1);
    const later = play(picked.state, 100);

    const { state } = play(addDrop(later.state, "samurai", center), 1);

    expect(state.boostTicks.samurai).toBe(BOOSTS.samurai.ticks);
  });
});
