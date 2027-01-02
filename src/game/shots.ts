import { AMMUNITION, AUTO_SHOOTING, BOOSTS, KETCHUP, UPGRADES } from "./config";
import { hurtEnemies, isHitBy } from "./enemyHits";
import { pushedBack } from "./forkPush";
import { advancedFricadelle, burstAround, isBackInHand, isFricadelleInHand, isTurningBack, thrownFricadelle } from "./fricadelle";
import { addPoints, distanceBetween, isOutsideMap, touchesProp, turnedTowards, vectorTowards } from "./geometry";
import { isCrying, scatterVelocity } from "./onionClouds";
import { burstsOf } from "./shotBurst";
import { Enemy, EnemyShot, GameEvent, GameState, PlayerShot, Point, Shot, StepResult, TickInput } from "./state";
import { hasPot, heldWeapon, ketchupPerShot, ketchupShotDamage, shotCooldownFactor } from "./upgrades";

export const fireWeapon = (state: GameState, input: TickInput): StepResult =>
  hasPot(state.upgrades) ? fireFromPot(state, input) : throwFricadelle(state, input);

export const moveShots = (state: GameState): StepResult => {
  let enemies = state.enemies;
  const shots: PlayerShot[] = [];
  const events: GameEvent[] = [];

  for (const shot of state.shots) {
    const burst = burstOfShot(shot, enemies, state.upgrades);
    enemies = burst.enemies;
    events.push(...burst.events);

    const moved = advancedShot(shot, state);
    // The fricadelle flies over the props and comes back even from the edge of the map.
    if (moved.kind !== "fricadelle" && isStopped(moved, KETCHUP.radius)) {
      continue;
    }

    const hitEnemies = enemiesHitBy(moved, enemies);
    const hitResult = applyHits(moved, hitEnemies, enemies, state.upgrades);
    enemies = hitResult.enemies;
    events.push(...hitResult.events);
    shots.push(...shotsStillFlyingAfterHits(moved, hitEnemies, state.player.position));
  }

  return { state: { ...state, enemies, shots }, events };
};

export const moveEnemyShots = (state: GameState): StepResult => {
  const unstoppedShots = state.enemyShots
    .map(advancedEnemyShot)
    .filter((shot) => !isStopped(shot, AMMUNITION[shot.kind].radius));
  const shotsStillFlying = unstoppedShots.filter((shot) => shot.ticksLeft !== 0);
  const bursts = unstoppedShots.flatMap(burstsOf);
  const pieces = bursts.flatMap((burst) => burst.pieces).map((piece, index) => ({ id: state.nextId + index, ...piece }));
  const events: GameEvent[] = bursts.map(({ position }) => ({ type: "shotBurst", position }));

  return { state: { ...state, nextId: state.nextId + pieces.length, enemyShots: [...shotsStillFlying, ...pieces] }, events };
};

// The mascot shoots from her pot a squirt of ketchup or, with the fry fork, a fork.
const fireFromPot = (state: GameState, { shootAt, isAutoShot }: TickInput): StepResult => {
  const { player } = state;
  const ticksUntilNextShot = player.ketchupCooldownTicks - 1;
  const cooldown = Math.max(0, ticksUntilNextShot);
  const cooledState = { ...state, player: { ...player, ketchupCooldownTicks: cooldown } };
  // A shot aimed at the mascot herself has no direction: it would stay where it is.
  if (shootAt === null || distanceBetween(player.position, shootAt) === 0 || cooldown > 0 || player.reloadTicksLeft > 0) {
    return { state: cooledState, events: [] };
  }

  const aimedVelocity = vectorTowards(player.position, shootAt, KETCHUP.speed);
  const muzzles = muzzlesOf(player.position, aimedVelocity, ketchupPerShot(state.upgrades.multiShot));
  const { velocities, randomState } = jetVelocitiesOf(state, aimedVelocity, muzzles.length);
  const isPicAFritesHeld = heldWeapon(state.upgrades) === "picAFrites";
  const shots: PlayerShot[] = muzzles.map((position, index) => ({
    id: state.nextId + index,
    position,
    velocity: velocities[index],
    ...(isPicAFritesHeld ? { kind: "fryFork", piercedEnemyIds: [] } : { kind: "ketchup" }),
  }));

  return {
    state: {
      ...cooledState,
      randomState,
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

const throwFricadelle = (state: GameState, { shootAt }: TickInput): StepResult => {
  const { player } = state;
  if (shootAt === null || distanceBetween(player.position, shootAt) === 0 || !isFricadelleInHand(state)) {
    return { state, events: [] };
  }

  const aimedVelocity = vectorTowards(player.position, shootAt, UPGRADES.fricadelle.speed);
  const { velocities, randomState } = jetVelocitiesOf(state, aimedVelocity, 1);
  const fricadelle = thrownFricadelle(state.nextId, player.position, velocities[0]);

  return {
    state: { ...state, randomState, nextId: state.nextId + 1, shots: [...state.shots, fricadelle] },
    events: [{ type: "shotFired", shooter: "player", position: player.position }],
  };
};

// The special fricadelle bursts on the tick it turns back, from the end of its flight.
const burstOfShot = (shot: PlayerShot, enemies: Enemy[], upgrades: GameState["upgrades"]): { enemies: Enemy[]; events: GameEvent[] } => {
  const isBursting = shot.kind === "fricadelle" && upgrades.fricadelleSpeciale > 0 && isTurningBack(shot);

  return isBursting ? burstAround(shot.position, enemies) : { enemies, events: [] };
};

const advancedShot = (shot: PlayerShot, state: GameState): PlayerShot =>
  shot.kind === "fricadelle" ? advancedFricadelle(shot, state) : { ...shot, position: addPoints(shot.position, shot.velocity) };

// The squirt hits only one vegetable. The fork and the fricadelle hit all those they have not gone through yet.
const enemiesHitBy = (shot: PlayerShot, enemies: Enemy[]): Enemy[] => {
  const radius = shot.kind === "fricadelle" ? UPGRADES.fricadelle.radius : KETCHUP.radius;
  const touchedEnemies = enemies.filter((enemy) => isHitBy(enemy, { position: shot.position, radius }));
  if (shot.kind === "ketchup") {
    return touchedEnemies.slice(0, 1);
  }

  return touchedEnemies.filter(({ id }) => !shot.piercedEnemyIds.includes(id));
};

const damageOf = (shot: PlayerShot, upgrades: GameState["upgrades"]): number =>
  shot.kind === "fricadelle" ? UPGRADES.fricadelle.damage : ketchupShotDamage(upgrades.salt);

// The vegetables hurt by the shot and, with the fork push, knocked back by the fork.
const applyHits = (
  shot: PlayerShot,
  hitEnemies: Enemy[],
  enemies: Enemy[],
  upgrades: GameState["upgrades"],
): { enemies: Enemy[]; events: GameEvent[] } => {
  const hurt = hurtEnemies(enemies, hitEnemies, damageOf(shot, upgrades));
  if (shot.kind !== "fryFork" || upgrades.forkPush === 0) {
    return hurt;
  }

  const pushed = pushedBack(hurt.enemies, hitEnemies, shot.velocity);

  return { enemies: pushed.enemies, events: [...hurt.events, ...pushed.events] };
};

// The fork and the fricadelle carry on and remember what they went through. The returned fricadelle leaves the shots:
// the mascot has it in hand. The squirt that hit stops.
const shotsStillFlyingAfterHits = (shot: PlayerShot, hitEnemies: Enemy[], playerPosition: Point): PlayerShot[] => {
  if (shot.kind === "ketchup") {
    return hitEnemies.length > 0 ? [] : [shot];
  }
  if (shot.kind === "fricadelle" && isBackInHand(shot, playerPosition)) {
    return [];
  }

  return [{ ...shot, piercedEnemyIds: [...shot.piercedEnemyIds, ...hitEnemies.map(({ id }) => id)] }];
};

// Where side by side squirts start, on both sides of the player, across their direction.
const muzzlesOf = (position: Point, velocity: Point, count: number): Point[] => {
  const across = vectorTowards({ x: 0, y: 0 }, { x: -velocity.y, y: velocity.x }, UPGRADES.multiShot.spacing);

  return Array.from({ length: count }, (_, index) => {
    const place = index - (count - 1) / 2;

    return addPoints(position, { x: across.x * place, y: across.y * place });
  });
};

// When the mascot cries, each squirt has its own offset. With dry eyes, no draw.
const jetVelocitiesOf = (state: GameState, aimedVelocity: Point, count: number): { velocities: Point[]; randomState: number } => {
  let { randomState } = state;

  if (!isCrying(state)) {
    return { velocities: new Array<Point>(count).fill(aimedVelocity), randomState };
  }

  const velocities: Point[] = [];

  for (let jet = 0; jet < count; jet++) {
    const scattered = scatterVelocity(aimedVelocity, randomState);
    randomState = scattered.randomState;
    velocities.push(scattered.velocity);
  }

  return { velocities, randomState };
};

const cooldownAfterShot = ({ boostTicks, upgrades }: GameState, { isAutoShot }: { isAutoShot: boolean }): number => {
  const mouseCooldown = boostTicks.samurai > 0 ? BOOSTS.samurai.cooldownTicks : KETCHUP.cooldownTicks;

  const cooldown = mouseCooldown * shotCooldownFactor(upgrades);

  return isAutoShot ? cooldown / AUTO_SHOOTING.paceShare : cooldown;
};

// A wait that ends in the middle of a tick is taken off the next one: the average pace stays exact.
const overdueTicks = (ticksUntilNextShot: number): number => (ticksUntilNextShot > -1 ? ticksUntilNextShot : 0);

const advancedEnemyShot = (shot: EnemyShot): EnemyShot => {
  const velocity = bentVelocityOf(shot);
  const position = addPoints(shot.position, velocity);
  if (shot.ticksLeft === undefined) {
    return { ...shot, position, velocity };
  }

  return { ...shot, position, velocity, ticksLeft: shot.ticksLeft - 1 };
};

// A projectile that bends its path keeps the same angle with the line joining it to its starting point: it turns around
// that point without ever getting closer to it.
const bentVelocityOf = ({ kind, position, velocity, thrownFrom }: EnemyShot): Point => {
  const { speed, bend } = AMMUNITION[kind];
  // At its starting point, that line does not exist yet.
  if (bend === undefined || thrownFrom === undefined || distanceBetween(thrownFrom, position) === 0) {
    return velocity;
  }

  const awayFromStart = vectorTowards(thrownFrom, position, 1);

  return vectorTowards({ x: 0, y: 0 }, turnedTowards(awayFromStart, { x: 1, y: bend }), speed);
};

const isStopped = ({ position }: Shot, radius: number): boolean =>
  isOutsideMap(position) || touchesProp({ position, radius });
