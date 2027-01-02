import { createEnemy } from "../../game/enemies";
import { Enemy, EnemyKind, Point } from "../../game";
import { ARROW_INSET, BOOST_BADGES_INSET, BOSS_BAR_INSET, offScreenArrows } from "./arrows";
import { cameraOrigin } from "./camera";
import { VIEW } from "./projection";

const camera = { x: 1000, y: 1000 };

const enemyAt = (kind: EnemyKind, position: Point): Enemy => createEnemy({ id: 1, kind, position });

const noBoost = { mayo: 0, samurai: 0 };

const arrowsFor = (...enemies: Enemy[]) => offScreenArrows({ enemies, boostTicks: noBoost }, cameraOrigin(camera));

describe("the arrows to the enemies out of view", () => {
  test("an enemy on screen has no arrow", () => {
    expect(arrowsFor(enemyAt("carrot", { x: 1100, y: 900 }))).toEqual([]);
  });

  test("an enemy far to the left of the screen has an arrow on the left edge, pointing left", () => {
    // On the map, the left of the screen is the direction (-1, 1).
    const [arrow] = arrowsFor(enemyAt("carrot", { x: 100, y: 1900 }));

    expect(arrow.x).toBeCloseTo(ARROW_INSET);
    expect(arrow.y).toBeGreaterThan(ARROW_INSET);
    expect(arrow.y).toBeLessThan(VIEW.height - ARROW_INSET);
    expect(Math.abs(arrow.angle)).toBeGreaterThan(Math.PI * 0.9);
  });

  test("an enemy far below the screen has an arrow on the bottom edge, pointing down", () => {
    const [arrow] = arrowsFor(enemyAt("broccoli", { x: 1900, y: 1900 }));

    expect(arrow.y).toBeCloseTo(VIEW.height - ARROW_INSET);
    expect(arrow.angle).toBeCloseTo(Math.PI / 2, 1);
  });

  test("the boss has its own arrow, drawn over the others", () => {
    const boss = enemyAt("sprout", { x: 100, y: 100 });
    const carrot = enemyAt("carrot", { x: 1900, y: 1900 });

    const arrows = arrowsFor(boss, carrot);

    expect(arrows.map(({ kind, isBoss }) => [kind, isBoss])).toEqual([["carrot", false], ["sprout", true]]);
  });

  test("an arrow at the bottom stays above the bar of the boss", () => {
    const boss = enemyAt("sprout", { x: 100, y: 100 });
    const broccoli = enemyAt("broccoli", { x: 1900, y: 1900 });

    const [arrow] = arrowsFor(boss, broccoli);

    expect(arrow.y).toBeCloseTo(VIEW.height - BOSS_BAR_INSET);
  });

  test("an arrow at the top stays under the badges of the sauces", () => {
    const enemies = [enemyAt("carrot", { x: 100, y: 100 })];

    const [arrow] = offScreenArrows({ enemies, boostTicks: { mayo: 60, samurai: 0 } }, cameraOrigin(camera));

    expect(arrow.y).toBeCloseTo(BOOST_BADGES_INSET);
  });
});
