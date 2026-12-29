import { AMMUNITION, BOOSTS, ENEMIES, PLAYER, WAVES } from "./config";
import { distanceBetween, moveWithinMap, vectorTowards } from "./geometry";
import { AmmunitionKind, Enemy, EnemyShot, GameEvent, GameState, Gun, Point, StepResult } from "./state";
import { isInSight } from "./sight";
import { tickDown } from "./tickDown";

const CONTACT_OVERLAP = 1;

const AMMUNITION_OF_GUN: Record<Gun["type"], AmmunitionKind> = { aimed: "kernel", ring: "leaf" };

// Des directions données par leurs coordonnées, sans angle : sinus et cosinus peuvent varier d'un moteur à l'autre.
const toPoint = ([x, y]: number[]): Point => ({ x, y });
const RING_AIMS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]].map(toPoint);
const TURNED_RING_AIMS = [[2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2], [1, -2], [2, -1]].map(toPoint);

type NewEnemy = Pick<Enemy, "id" | "kind" | "position"> & { health?: number };

export const createEnemy = ({ id, kind, position, health = ENEMIES[kind].health }: NewEnemy): Enemy => {
  const { gun } = ENEMIES[kind];

  return { id, kind, position, health, maxHealth: health, gunCooldownTicks: gun?.cooldownTicks ?? 0 };
};

export const moveEnemies = (state: GameState): StepResult => {
  const enemies = state.enemies.map((enemy) => {
    const enemyCircle = { position: enemy.position, radius: ENEMIES[enemy.kind].radius };
    const offset = offsetOf(enemy, state.player.position, walkingSpeed(enemy, state));
    const position = moveWithinMap(enemyCircle, scaledBy(offset, mayoFactor(state)));

    return { ...enemy, position };
  });

  return { state: { ...state, enemies }, events: [] };
};

export const fireGuns = (state: GameState): StepResult => {
  let { nextId } = state;
  const enemyShots: EnemyShot[] = [...state.enemyShots];
  const events: GameEvent[] = [];
  const target = state.player.position;

  const enemies = state.enemies.map((enemy) => {
    const { gun } = ENEMIES[enemy.kind];
    if (gun === null) {
      return enemy;
    }

    const cooldown = tickDown(enemy.gunCooldownTicks);
    const velocities = cooldown > 0 ? [] : volleyOf(gun, { shooterPosition: enemy.position, target, tick: state.tick });
    if (velocities.length === 0) {
      return { ...enemy, gunCooldownTicks: cooldown };
    }

    for (const velocity of velocities) {
      enemyShots.push({ id: nextId++, kind: AMMUNITION_OF_GUN[gun.type], position: enemy.position, velocity });
    }
    events.push({ type: "shotFired", shooter: "enemy", position: enemy.position });

    return { ...enemy, gunCooldownTicks: gun.cooldownTicks };
  });

  return { state: { ...state, nextId, enemies, enemyShots }, events };
};

const walkingSpeed = ({ kind, position }: Enemy, { waveNumber, player }: GameState): number => {
  const { addedPerWave, highestFactor, hurryFactor } = WAVES.speed;
  const waveFactor = Math.min(highestFactor, 1 + addedPerWave * Math.max(0, waveNumber - 1));
  const hurry = isInSight(position, player.position) ? 1 : hurryFactor;

  return ENEMIES[kind].speed * waveFactor * hurry;
};

const mayoFactor = ({ boostTicks }: GameState): number => (boostTicks.mayo > 0 ? BOOSTS.mayo.enemySpeedFactor : 1);

// Un tireur garde ses distances, les autres ennemis foncent sur le joueur.
const offsetOf = ({ kind, position }: Enemy, player: Point, speed: number): Point => {
  const { gun } = ENEMIES[kind];
  const distance = distanceBetween(position, player);

  if (gun?.type !== "aimed") {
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

const scaledBy = ({ x, y }: Point, factor: number): Point => ({ x: x * factor, y: y * factor });

interface Volley {
  shooterPosition: Point;
  target: Point;
  tick: number;
}

/** La vitesse de chaque projectile tiré maintenant, aucun quand la cible est hors de portée. */
const volleyOf = (gun: Gun, { shooterPosition, target, tick }: Volley): Point[] => {
  if (gun.type === "ring") {
    // Une volée sur deux est tournée : rester dans un trou ne suffit pas.
    const isTurned = Math.floor(tick / gun.cooldownTicks) % 2 === 1;
    const aims = isTurned ? TURNED_RING_AIMS : RING_AIMS;

    return aims.map((aim) => vectorTowards({ x: 0, y: 0 }, aim, AMMUNITION.leaf.speed));
  }
  if (distanceBetween(shooterPosition, target) > gun.range) {
    return [];
  }

  return [vectorTowards(shooterPosition, target, AMMUNITION.kernel.speed)];
};
