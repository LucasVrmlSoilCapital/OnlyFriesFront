import { ENEMIES } from "./config";
import { Circle, circlesTouch } from "./geometry";
import { isAirborne } from "./jump";
import { Enemy, GameEvent } from "./state";

export const isHitBy = (enemy: Enemy, area: Circle): boolean =>
  !isAirborne(enemy) && circlesTouch({ position: enemy.position, radius: ENEMIES[enemy.kind].radius }, area);

export const hurtEnemies = (
  enemies: Enemy[],
  hitEnemies: Enemy[],
  damage: number,
): { enemies: Enemy[]; events: GameEvent[] } => {
  const hitIds = new Set(hitEnemies.map((enemy) => enemy.id));
  const enemiesAfterHit = enemies.map((enemy) =>
    hitIds.has(enemy.id) ? { ...enemy, health: enemy.health - damage } : enemy,
  );
  const events: GameEvent[] = hitEnemies.map(({ id, position }) => ({ type: "enemyHit", enemyId: id, position }));

  return { enemies: enemiesAfterHit, events };
};
