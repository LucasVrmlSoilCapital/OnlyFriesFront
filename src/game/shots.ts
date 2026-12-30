import { AMMUNITION, AUTO_SHOOTING, BOOSTS, KETCHUP, UPGRADES } from "./config";
import { hurtEnemies, isHitBy } from "./enemyHits";
import { addPoints, distanceBetween, isOutsideMap, touchesProp, vectorTowards } from "./geometry";
import { EnemyShot, GameEvent, GameState, Point, Shot, StepResult, TickInput } from "./state";
import { ketchupPerShot, shotCooldownFactor } from "./upgrades";

export const shootKetchup = (state: GameState, { shootAt, isAutoShot }: TickInput): StepResult => {
  const { player } = state;
  const ticksUntilNextShot = player.ketchupCooldownTicks - 1;
  const cooldown = Math.max(0, ticksUntilNextShot);
  const cooledState = { ...state, player: { ...player, ketchupCooldownTicks: cooldown } };
  // Un tir visant la mascotte elle-même n'a pas de direction : il resterait sur place.
  if (shootAt === null || distanceBetween(player.position, shootAt) === 0 || cooldown > 0 || player.reloadTicksLeft > 0) {
    return { state: cooledState, events: [] };
  }

  const velocity = vectorTowards(player.position, shootAt, KETCHUP.speed);
  const shots = muzzlesOf(player.position, velocity, ketchupPerShot(state.upgrades.multiShot)).map((position, index) => ({
    id: state.nextId + index,
    position,
    velocity,
  }));

  return {
    state: {
      ...cooledState,
      nextId: state.nextId + shots.length,
      player: {
        ...player,
        ketchupCooldownTicks: cooldownAfterShot(state, { isAutoShot }) + overdueTicks(ticksUntilNextShot),
        shotsLeft: player.shotsLeft - 1,
      },
      shots: [...state.shots, ...shots],
    },
    events: [{ type: "shotFired", shooter: "player", position: player.position }],
  };
};

export const moveShots = (state: GameState): StepResult => {
  let enemies = state.enemies;
  const shots: Shot[] = [];
  const events: GameEvent[] = [];

  for (const shot of state.shots) {
    const moved = { ...shot, position: addPoints(shot.position, shot.velocity) };
    if (isStopped(moved, KETCHUP.radius)) {
      continue;
    }

    const target = enemies.find((enemy) => isHitBy(enemy, { position: moved.position, radius: KETCHUP.radius }));
    if (target === undefined) {
      shots.push(moved);
      continue;
    }

    const hitResult = hurtEnemies(enemies, [target], KETCHUP.damage);
    enemies = hitResult.enemies;
    events.push(...hitResult.events);
  }

  return { state: { ...state, enemies, shots }, events };
};

export const moveEnemyShots = (state: GameState): StepResult => {
  const enemyShots = state.enemyShots
    .map(advancedEnemyShot)
    .filter((shot) => shot.ticksLeft !== 0 && !isStopped(shot, AMMUNITION[shot.kind].radius));

  return { state: { ...state, enemyShots }, events: [] };
};

// Les départs de giclées côte à côte, de part et d'autre du joueur, en travers de leur direction.
const muzzlesOf = (position: Point, velocity: Point, count: number): Point[] => {
  const across = vectorTowards({ x: 0, y: 0 }, { x: -velocity.y, y: velocity.x }, UPGRADES.multiShot.spacing);

  return Array.from({ length: count }, (_, index) => {
    const place = index - (count - 1) / 2;

    return addPoints(position, { x: across.x * place, y: across.y * place });
  });
};

const cooldownAfterShot = ({ boostTicks, upgrades }: GameState, { isAutoShot }: { isAutoShot: boolean }): number => {
  const mouseCooldown = boostTicks.samurai > 0 ? BOOSTS.samurai.cooldownTicks : KETCHUP.cooldownTicks;

  const cooldown = mouseCooldown * shotCooldownFactor(upgrades.multiShot);

  return isAutoShot ? cooldown / AUTO_SHOOTING.paceShare : cooldown;
};

// Une attente finie au milieu d'un tick est déduite de la suivante : la cadence moyenne reste exacte.
const overdueTicks = (ticksUntilNextShot: number): number => (ticksUntilNextShot > -1 ? ticksUntilNextShot : 0);

const advancedEnemyShot = (shot: EnemyShot): EnemyShot => {
  const position = addPoints(shot.position, shot.velocity);
  if (shot.ticksLeft === undefined) {
    return { ...shot, position };
  }

  return { ...shot, position, ticksLeft: shot.ticksLeft - 1 };
};

const isStopped = ({ position }: Shot, radius: number): boolean =>
  isOutsideMap(position) || touchesProp({ position, radius });
