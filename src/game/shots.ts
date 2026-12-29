import { AMMUNITION, BOOSTS, KETCHUP } from "./config";
import { hurtEnemies, isHitBy } from "./enemyHits";
import { addPoints, distanceBetween, isOutsideMap, touchesProp, vectorTowards } from "./geometry";
import { EnemyShot, GameEvent, GameState, Shot, StepResult, TickInput } from "./state";
import { tickDown } from "./tickDown";

export const shootKetchup = (state: GameState, { shootAt }: TickInput): StepResult => {
  const { player } = state;
  const cooldown = tickDown(player.ketchupCooldownTicks);
  const cooledState = { ...state, player: { ...player, ketchupCooldownTicks: cooldown } };
  // Un tir visant la mascotte elle-même n'a pas de direction : il resterait sur place.
  if (shootAt === null || distanceBetween(player.position, shootAt) === 0 || cooldown > 0) {
    return { state: cooledState, events: [] };
  }

  const velocity = vectorTowards(player.position, shootAt, KETCHUP.speed);
  const shot = { id: state.nextId, position: player.position, velocity };

  return {
    state: {
      ...cooledState,
      nextId: state.nextId + 1,
      player: { ...player, ketchupCooldownTicks: cooldownAfterShot(state) },
      shots: [...state.shots, shot],
    },
    events: [{ type: "shotFired", shooter: "player", position: player.position }],
  };
};

const cooldownAfterShot = ({ boostTicks }: GameState): number =>
  boostTicks.samurai > 0 ? BOOSTS.samurai.cooldownTicks : KETCHUP.cooldownTicks;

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

const advancedEnemyShot = (shot: EnemyShot): EnemyShot => {
  const position = addPoints(shot.position, shot.velocity);
  if (shot.ticksLeft === undefined) {
    return { ...shot, position };
  }

  return { ...shot, position, ticksLeft: shot.ticksLeft - 1 };
};

const isStopped = ({ position }: Shot, radius: number): boolean =>
  isOutsideMap(position) || touchesProp({ position, radius });
