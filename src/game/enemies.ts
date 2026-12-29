import { BOOSTS, CORN_KERNEL, ENEMIES, PLAYER } from "./config";
import { distanceBetween, moveWithinMap, vectorTowards } from "./geometry";
import { Enemy, GameEvent, GameState, Point, Shot, StepResult } from "./state";
import { tickDown } from "./tickDown";

const CONTACT_OVERLAP = 1;

export const createEnemy = ({ id, kind, position }: Pick<Enemy, "id" | "kind" | "position">): Enemy => {
  const { health, gun } = ENEMIES[kind];

  return { id, kind, position, health, gunCooldownTicks: gun?.cooldownTicks ?? 0 };
};

export const moveEnemies = (state: GameState): StepResult => {
  const speedFactor = state.boostTicks.mayo > 0 ? BOOSTS.mayo.enemySpeedFactor : 1;
  const enemies = state.enemies.map((enemy) => {
    const enemyCircle = { position: enemy.position, radius: ENEMIES[enemy.kind].radius };
    const offset = offsetOf(enemy, state.player.position);
    const position = moveWithinMap(enemyCircle, scaledBy(offset, speedFactor));

    return { ...enemy, position };
  });

  return { state: { ...state, enemies }, events: [] };
};

export const fireGuns = (state: GameState): StepResult => {
  let { nextId } = state;
  const enemyShots: Shot[] = [...state.enemyShots];
  const events: GameEvent[] = [];
  const target = state.player.position;

  const enemies = state.enemies.map((enemy) => {
    const { gun } = ENEMIES[enemy.kind];
    if (gun === null) {
      return enemy;
    }

    const cooldown = tickDown(enemy.gunCooldownTicks);
    const isInRange = distanceBetween(enemy.position, target) <= gun.range;
    if (cooldown > 0 || !isInRange) {
      return { ...enemy, gunCooldownTicks: cooldown };
    }

    const velocity = vectorTowards(enemy.position, target, CORN_KERNEL.speed);
    enemyShots.push({ id: nextId++, position: enemy.position, velocity });
    events.push({ type: "shotFired", shooter: "enemy", position: enemy.position });

    return { ...enemy, gunCooldownTicks: gun.cooldownTicks };
  });

  return { state: { ...state, nextId, enemies, enemyShots }, events };
};

const scaledBy = ({ x, y }: Point, factor: number): Point => ({ x: x * factor, y: y * factor });

// Un tireur garde ses distances, les autres ennemis foncent sur le joueur.
const offsetOf = ({ kind, position }: Enemy, player: Point): Point => {
  const { speed, gun } = ENEMIES[kind];
  const distance = distanceBetween(position, player);

  if (gun === null) {
    // Un peu plus près que le contact : l'arrondi ne doit pas faire manquer le coup.
    const stoppingDistance = ENEMIES[kind].radius + PLAYER.radius - CONTACT_OVERLAP;
    return vectorTowards(position, player, Math.min(speed, Math.max(0, distance - stoppingDistance)));
  }
  if (distance > gun.keptDistance + gun.tolerance) {
    return vectorTowards(position, player, speed);
  }
  if (distance < gun.keptDistance - gun.tolerance) {
    return vectorTowards(position, player, -speed);
  }

  return { x: 0, y: 0 };
};
