import { ENEMIES } from "./config";
import { Circle, circlesTouch } from "./geometry";
import { Enemy, GameEvent } from "./state";

export const isHitBy = (enemy: Enemy, area: Circle): boolean =>
  circlesTouch({ position: enemy.position, radius: ENEMIES[enemy.kind].radius }, area);

export const hurtEnemies = (
  enemies: Enemy[],
  hit: Enemy[],
  damage: number,
): { enemies: Enemy[]; events: GameEvent[] } => {
  const hitIds = new Set(hit.map((enemy) => enemy.id));
  const hurt = enemies.map((enemy) =>
    hitIds.has(enemy.id) ? { ...enemy, health: enemy.health - damage } : enemy,
  );
  const events: GameEvent[] = hit.map(({ id, position }) => ({ type: "enemyHit", enemyId: id, position }));

  return { enemies: hurt, events };
};
