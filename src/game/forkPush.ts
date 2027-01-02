import { ENEMIES, UPGRADES } from "./config";
import { moveWithinMap, vectorTowards } from "./geometry";
import { Enemy, GameEvent, Point } from "./state";

/**
 * The vegetables after the fork push: those of `hitEnemies` are knocked back the way of `forkVelocity`, except a boss.
 */
export const pushedBack = (enemies: Enemy[], hitEnemies: Enemy[], forkVelocity: Point): { enemies: Enemy[]; events: GameEvent[] } => {
  const pushedIds = new Set(hitEnemies.filter(({ kind }) => !ENEMIES[kind].isBoss).map(({ id }) => id));
  const offset = vectorTowards({ x: 0, y: 0 }, forkVelocity, UPGRADES.forkPush.distance);
  const events: GameEvent[] = [];

  const enemiesAfterPush = enemies.map((enemy) => {
    if (!pushedIds.has(enemy.id)) {
      return enemy;
    }

    const circle = { position: enemy.position, radius: ENEMIES[enemy.kind].radius };
    const position = moveWithinMap(circle, offset);
    events.push({ type: "enemyPushed", positionBeforePush: enemy.position, position });

    return { ...enemy, position };
  });

  return { enemies: enemiesAfterPush, events };
};
