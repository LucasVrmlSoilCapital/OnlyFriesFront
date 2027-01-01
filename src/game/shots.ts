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
    // La fricadelle vole par-dessus les décors et revient même du bord de la carte.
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

// La mascotte tire de son pot une giclée de ketchup ou, avec le pic à frites, une fourchette.
const fireFromPot = (state: GameState, { shootAt, isAutoShot }: TickInput): StepResult => {
  const { player } = state;
  const ticksUntilNextShot = player.ketchupCooldownTicks - 1;
  const cooldown = Math.max(0, ticksUntilNextShot);
  const cooledState = { ...state, player: { ...player, ketchupCooldownTicks: cooldown } };
  // Un tir visant la mascotte elle-même n'a pas de direction : il resterait sur place.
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

// La fricadelle spéciale éclate au tick où elle fait demi-tour, depuis le bout de son vol.
const burstOfShot = (shot: PlayerShot, enemies: Enemy[], upgrades: GameState["upgrades"]): { enemies: Enemy[]; events: GameEvent[] } => {
  const isBursting = shot.kind === "fricadelle" && upgrades.fricadelleSpeciale > 0 && isTurningBack(shot);

  return isBursting ? burstAround(shot.position, enemies) : { enemies, events: [] };
};

const advancedShot = (shot: PlayerShot, state: GameState): PlayerShot =>
  shot.kind === "fricadelle" ? advancedFricadelle(shot, state) : { ...shot, position: addPoints(shot.position, shot.velocity) };

// La giclée ne touche qu'un légume. La fourchette et la fricadelle touchent tous ceux qu'elles n'ont pas encore traversés.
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

// Les légumes blessés par le tir et, avec le coup de fourchette, reculés par la fourchette.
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

// La fourchette et la fricadelle poursuivent leur route et retiennent ce qu'elles ont traversé. La fricadelle revenue
// quitte les tirs : la mascotte l'a en main. La giclée qui a touché s'arrête.
const shotsStillFlyingAfterHits = (shot: PlayerShot, hitEnemies: Enemy[], playerPosition: Point): PlayerShot[] => {
  if (shot.kind === "ketchup") {
    return hitEnemies.length > 0 ? [] : [shot];
  }
  if (shot.kind === "fricadelle" && isBackInHand(shot, playerPosition)) {
    return [];
  }

  return [{ ...shot, piercedEnemyIds: [...shot.piercedEnemyIds, ...hitEnemies.map(({ id }) => id)] }];
};

// Les départs de giclées côte à côte, de part et d'autre du joueur, en travers de leur direction.
const muzzlesOf = (position: Point, velocity: Point, count: number): Point[] => {
  const across = vectorTowards({ x: 0, y: 0 }, { x: -velocity.y, y: velocity.x }, UPGRADES.multiShot.spacing);

  return Array.from({ length: count }, (_, index) => {
    const place = index - (count - 1) / 2;

    return addPoints(position, { x: across.x * place, y: across.y * place });
  });
};

// Quand la mascotte pleure, chaque giclée a son propre écart. Les yeux secs, aucun tirage.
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

// Une attente finie au milieu d'un tick est déduite de la suivante : la cadence moyenne reste exacte.
const overdueTicks = (ticksUntilNextShot: number): number => (ticksUntilNextShot > -1 ? ticksUntilNextShot : 0);

const advancedEnemyShot = (shot: EnemyShot): EnemyShot => {
  const velocity = bentVelocityOf(shot);
  const position = addPoints(shot.position, velocity);
  if (shot.ticksLeft === undefined) {
    return { ...shot, position, velocity };
  }

  return { ...shot, position, velocity, ticksLeft: shot.ticksLeft - 1 };
};

// Un projectile qui courbe sa route garde le même angle avec la droite qui le relie à son point de départ : il tourne
// autour de ce point sans jamais s'en rapprocher.
const bentVelocityOf = ({ kind, position, velocity, thrownFrom }: EnemyShot): Point => {
  const { speed, bend } = AMMUNITION[kind];
  // À son point de départ, cette droite n'existe pas encore.
  if (bend === undefined || thrownFrom === undefined || distanceBetween(thrownFrom, position) === 0) {
    return velocity;
  }

  const awayFromStart = vectorTowards(thrownFrom, position, 1);

  return vectorTowards({ x: 0, y: 0 }, turnedTowards(awayFromStart, { x: 1, y: bend }), speed);
};

const isStopped = ({ position }: Shot, radius: number): boolean =>
  isOutsideMap(position) || touchesProp({ position, radius });
