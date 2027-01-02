import { isDuoWave, roundsBeforeWave } from "./bossTurns";
import { AMMUNITION, BIG_LEAF, BOOSTS, ENEMIES, PLAYER, UPGRADES, WAVES } from "./config";
import { bigLeafThrownBy, isBigLeafNext } from "./bigLeaf";
import { nextDash } from "./dash";
import { cutPointOf } from "./pathCutting";
import { duoTurnAfterAttack, mayStartAttack } from "./duoTurns";
import { jumpPositionOf, nextJump } from "./jump";
import { distanceBetween, moveWithinMap, vectorTowards } from "./geometry";
import { AmmunitionKind, BigLeaf, Dash, DuoTurn, Enemy, EnemyShot, FanGun, FloretGun, GameEvent, GameState, Point, ProjectileGun, RingGun, StepResult } from "./state";
import { lostLayersOf } from "./layers";
import { canOpenSalvo } from "./salvo";
import { isInSight } from "./sight";
import { ticksBeforeBurstOf } from "./shotBurst";
import { speedUpReceivedBy } from "./speedUp";
import { nextPlaceOnWayRound } from "./surround";
import { isSlowedByTartare } from "./tartare";
import { tickDown } from "./tickDown";

const CONTACT_OVERLAP = 1;

const AMMUNITION_OF_GUN: Record<Exclude<ProjectileGun, FloretGun>["type"], AmmunitionKind> = { aimed: "kernel", ring: "leaf", fan: "bitterLeaf" };

// Directions given by their coordinates, with no angle: sine and cosine can differ from one engine to another.
const toPoint = ([x, y]: number[]): Point => ({ x, y });

// The sixteen directions of the sprout's ring, and the same ones turned by half a gap, from a quarter of the circle.
const turnedByQuarter = ({ x, y }: Point): Point => ({ x: -y, y: x });
const turnedByHalf = ({ x, y }: Point): Point => ({ x: -x, y: -y });
const aroundCircle = (quarter: number[][]): Point[] => {
  const firstQuarter = quarter.map(toPoint);
  const half = [...firstQuarter, ...firstQuarter.map(turnedByQuarter)];

  return [...half, ...half.map(turnedByHalf)];
};
const LEAF_RING_AIMS = aroundCircle([[1, 0], [12, 5], [1, 1], [5, 12]]);
const TURNED_LEAF_RING_AIMS = aroundCircle([[5, 1], [3, 2], [2, 3], [1, 5]]);

interface Volley {
  opensSalvo: boolean;
  /** The volley is the big leaf: it has no projectiles. */
  isBigLeaf: boolean;
  velocities: Point[];
  /** The volleys the salvo will have left. */
  volleysLeft: number;
  /** How long the attack opened by the volley lasts. */
  attackTicks: number;
}

type NewEnemy = Pick<Enemy, "id" | "kind" | "position"> & { health?: number };

export const createEnemy = ({ id, kind, position, health = ENEMIES[kind].health }: NewEnemy): Enemy => {
  const { gun, power } = ENEMIES[kind];
  const jump = power?.type === "jump" ? { phase: "resting" as const, ticksLeft: power.restTicks } : null;
  const gunCooldownTicks = gun?.cooldownTicks ?? 0;

  return { id, kind, position, health, maxHealth: health, gunCooldownTicks, salvosFired: 0, volleysLeft: 0, hasCalledGuard: false, dash: null, jump, hasReleasedCloud: false, burnCooldownTicks: 0 };
};

/** The life of an enemy that arrives at this wave. */
export const healthAtWave = (kind: Enemy["kind"], wave: number): number => {
  const { health, isBoss } = ENEMIES[kind];
  if (isBoss) {
    const aloneHealth = health * (wave / WAVES.boss.everyWaves);

    return isDuoWave(wave) ? Math.round(aloneHealth * WAVES.boss.duoHealthShare) : aloneHealth;
  }

  return Math.round(health * (1 + WAVES.healthAddedPerWave * (wave - 1)));
};

export const moveEnemies = (state: GameState): StepResult => {
  let { duoTurn } = state;
  const events: GameEvent[] = [];
  const enemies = state.enemies.map((enemy) => {
    const jump = nextJump(enemy, state.player.position, { mayStart: mayStartAttack(duoTurn, enemy) });
    if (jump?.phase === "crouching" && enemy.jump?.phase === "resting") {
      duoTurn = duoTurnAfterAttack(duoTurn, state.enemies, enemy, jumpTicksOf(enemy.kind));
    }
    if (jump?.phase === "landing") {
      events.push(landingEventOf(enemy.kind, jump.target));
    }
    const dash = nextDash(enemy, state.player.position, { mayStart: mayStartAttack(duoTurn, enemy) });
    if (dash !== null && enemy.dash === null) {
      duoTurn = duoTurnAfterAttack(duoTurn, state.enemies, enemy, dashTicksOf(enemy.kind));
    }

    return { ...enemy, position: jumpPositionOf(enemy, jump) ?? walkedPosition(enemy, dash, state), dash, jump };
  });

  return { state: { ...state, enemies, duoTurn }, events };
};

export const fireGuns = (state: GameState): StepResult => {
  let { nextId, duoTurn } = state;
  const enemyShots: EnemyShot[] = [...state.enemyShots];
  const bigLeaves: BigLeaf[] = [...state.bigLeaves];
  const events: GameEvent[] = [];
  const target = state.player.position;

  const enemies = state.enemies.map((enemy) => {
    const { gun } = ENEMIES[enemy.kind];
    // During the wind-up and the dash, a shooter does not shoot, and its wait does not run. Spores are not projectiles:
    // they are sown separately.
    if (gun === null || gun.type === "spores" || isCharging(enemy)) {
      return enemy;
    }

    const cooldown = cooldownAfterTick(gun, enemy, target);
    const volley = cooldown > 0 ? null : nextVolleyOf(gun, enemy, { target, waveNumber: state.waveNumber, duoTurn });
    if (volley === null) {
      return { ...enemy, gunCooldownTicks: cooldown };
    }

    events.push(shotEventOf(gun, enemy.position));
    if (volley.opensSalvo) {
      duoTurn = duoTurnAfterAttack(duoTurn, state.enemies, enemy, volley.attackTicks);
    }
    if (volley.isBigLeaf) {
      bigLeaves.push(bigLeafThrownBy(enemy, nextId++, target));
    }
    const kind = ammunitionOf(gun);
    const ticksLeft = ticksBeforeBurstOf(kind, enemy.position, target);
    for (const velocity of volley.velocities) {
      enemyShots.push({ id: nextId++, kind, position: enemy.position, velocity, ticksLeft });
    }

    return afterVolley(gun, enemy, volley.volleysLeft);
  });

  return { state: { ...state, nextId, enemies, enemyShots, bigLeaves, duoTurn }, events };
};

// Out of range, the broccoli's wait does not go below the length of its wind-up.
const cooldownAfterTick = (gun: ProjectileGun, { position, gunCooldownTicks }: Enemy, target: Point): number => {
  const cooldown = tickDown(gunCooldownTicks);
  if (gun.type !== "floret" || distanceBetween(position, target) <= gun.range) {
    return cooldown;
  }

  return Math.max(gun.windupTicks, cooldown);
};

const shotEventOf = (gun: ProjectileGun, position: Point): GameEvent =>
  gun.type === "floret" ? { type: "floretThrown", position } : { type: "shotFired", shooter: "enemy", position };

const ammunitionOf = (gun: ProjectileGun): AmmunitionKind =>
  gun.type === "floret" ? gun.ammunition : AMMUNITION_OF_GUN[gun.type];

const jumpTicksOf = (kind: Enemy["kind"]): number => {
  const { power } = ENEMIES[kind];

  return power?.type === "jump" ? power.crouchTicks + power.airTicks : 0;
};

const landingEventOf = (kind: Enemy["kind"], position: Point): GameEvent => {
  const { power } = ENEMIES[kind];
  const radius = power?.type === "jump" ? power.blastRadius : 0;

  return { type: "bossLanded", position, radius };
};

const dashTicksOf = (kind: Enemy["kind"]): number => {
  const { power } = ENEMIES[kind];

  return power?.type === "dash" ? power.windupTicks + power.dashTicks : 0;
};

const walkedPosition = (enemy: Enemy, dash: Dash | null, state: GameState): Point => {
  const enemyCircle = { position: enemy.position, radius: ENEMIES[enemy.kind].radius };
  const offset = dashOffsetOf(enemy.kind, dash) ?? walkingOffsetOf(enemy, state);

  return moveWithinMap(enemyCircle, scaledBy(offset, slowingFactorOf(enemy, state)));
};

// During the wind-up and the dash, the vegetable does not walk: `null` when it walks.
const dashOffsetOf = (kind: Enemy["kind"], dash: Dash | null): Point | null => {
  const { power } = ENEMIES[kind];
  if (power?.type !== "dash" || dash === null || dash.phase === "resting") {
    return null;
  }

  return scaledBy(dash.direction, dash.phase === "dashing" ? power.dashSpeed : 0);
};

const walkingOffsetOf = (enemy: Enemy, state: GameState): Point => {
  const speed = walkingSpeed(enemy, state);
  const slowedSpeed = speed * slowingFactorOf(enemy, state);
  const cutPoint = cutPointOf(enemy, state, slowedSpeed);
  if (cutPoint === null) {
    return offsetWhenNotCuttingPath(enemy, state, speed);
  }

  const distanceToCutPoint = distanceBetween(enemy.position, cutPoint);

  return vectorTowards(enemy.position, cutPoint, Math.min(speed, distanceToCutPoint));
};

const offsetWhenNotCuttingPath = (enemy: Enemy, state: GameState, speed: number): Point => {
  const nextPlace = nextPlaceOnWayRound(enemy, state);

  return nextPlace === null ? offsetOf(enemy, state.player.position, speed) : vectorTowards(enemy.position, nextPlace, speed);
};

// A shooter keeps its distance, the other enemies rush at the player.
const offsetOf = ({ kind, position }: Enemy, player: Point, speed: number): Point => {
  const { gun } = ENEMIES[kind];
  const distance = distanceBetween(position, player);

  if (gun === null || !("keptDistance" in gun)) {
    const stoppingDistance = stoppingDistanceOf(kind);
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

const stoppingDistanceOf = (kind: Enemy["kind"]): number => {
  const { holdingDistance, radius } = ENEMIES[kind];

  // A little closer than contact: rounding must not make the hit miss.
  return holdingDistance ?? radius + PLAYER.radius - CONTACT_OVERLAP;
};

const walkingSpeed = (enemy: Enemy, { waveNumber, player, enemies }: GameState): number => {
  const { addedPerWave, highestFactor, hurryFactor, highestSpeedNearGarlic } = WAVES.speed;
  const waveFactor = Math.min(highestFactor, 1 + addedPerWave * Math.max(0, waveNumber - 1));
  const speed = (ENEMIES[enemy.kind].speed + speedGainedFromLostLayers(enemy)) * waveFactor;

  // Out of sight, a vegetable is already hurrying: a garlic adds nothing to that.
  if (!isInSight(enemy.position, player.position)) {
    return speed * hurryFactor;
  }

  const speedUp = speedUpReceivedBy(enemy, enemies);

  return speedUp === null ? speed : Math.min(highestSpeedNearGarlic, speed * speedUp.speedFactor);
};

const speedGainedFromLostLayers = (enemy: Enemy): number => {
  const { power } = ENEMIES[enemy.kind];

  return power?.type === "layers" ? lostLayersOf(enemy) * power.addedSpeed : 0;
};

const scaledBy = ({ x, y }: Point, factor: number): Point => ({ x: x * factor, y: y * factor });

// Mayonnaise and tartare do not stack.
const slowingFactorOf = (enemy: Enemy, { boostTicks, tartarePuddles }: GameState): number => {
  if (boostTicks.mayo > 0) {
    return BOOSTS.mayo.enemySpeedFactor;
  }

  return isSlowedByTartare(enemy, tartarePuddles) ? UPGRADES.tartare.enemySpeedFactor : 1;
};

const isCharging = ({ dash }: Enemy): boolean => dash !== null && dash.phase !== "resting";

/**
 * The volley this vegetable fires now, `null` when it waits for its turn or cannot open a new salvo toward the target.
 */
const nextVolleyOf = (
  gun: ProjectileGun,
  enemy: Enemy,
  { target, waveNumber, duoTurn }: { target: Point; waveNumber: number; duoTurn: DuoTurn | null },
): Volley | null => {
  const { volleysInSalvo, shotSpeedFactor } = salvoStrengthOf(gun, waveNumber);
  // Zero between two salvos: the coming volley then opens the next one.
  const volleysToFire = enemy.volleysLeft || volleysInSalvo;
  const volleyIndex = volleysInSalvo - volleysToFire;
  const opensSalvo = volleyIndex === 0;
  if (opensSalvo && !mayStartAttack(duoTurn, enemy)) {
    return null;
  }

  const velocities = volleyVelocitiesOf(gun, enemy.position, target, volleyIndex);
  if (velocities.length === 0) {
    return null;
  }
  const isWithinBigLeafReach = distanceBetween(enemy.position, target) <= BIG_LEAF.reach;
  if (opensSalvo && isBigLeafNext(enemy) && isWithinBigLeafReach) {
    // The big leaf replaces the whole salvo. The other boss waits until it turns back.
    return { opensSalvo, isBigLeaf: true, velocities: [], volleysLeft: 0, attackTicks: BIG_LEAF.legTicks };
  }

  return {
    opensSalvo,
    isBigLeaf: false,
    velocities: velocities.map((velocity) => scaledBy(velocity, shotSpeedFactor)),
    volleysLeft: volleysToFire - 1,
    attackTicks: "volleyGapTicks" in gun ? (volleysInSalvo - 1) * gun.volleyGapTicks : 0,
  };
};

/** The number of volleys in a salvo and the speed factor of its shots at this wave. */
const salvoStrengthOf = (gun: ProjectileGun, waveNumber: number): { volleysInSalvo: number; shotSpeedFactor: number } => {
  if (gun.type === "aimed" || gun.type === "floret") {
    return { volleysInSalvo: 1, shotSpeedFactor: 1 };
  }

  const isDuo = isDuoWave(waveNumber);
  const rounds = roundsBeforeWave(waveNumber);
  const hardenings = isDuo ? Math.min(rounds, WAVES.boss.duoHighestHardenings) : rounds;
  const { volleys, speedFactor } = baseSalvoOf(gun, isDuo);
  const { addedVolleys, shotSpeedFactor } = WAVES.boss.eachLaterVisit;

  return { volleysInSalvo: volleys + hardenings * addedVolleys, shotSpeedFactor: speedFactor * compounded(shotSpeedFactor, hardenings) };
};

/**
 * A boss's salvo before any hardening: when he comes without the other boss, King Sprout starts from the gentler salvo
 * of his first visit.
 */
const baseSalvoOf = (gun: RingGun | FanGun, isDuo: boolean): { volleys: number; speedFactor: number } => {
  if (gun.type === "ring" && !isDuo) {
    const { volleys, leafSpeed } = gun.firstVisit;

    return { volleys, speedFactor: leafSpeed / AMMUNITION.leaf.speed };
  }

  return { volleys: gun.volleys, speedFactor: 1 };
};

// Multiplied once per hardening: the result of a power can differ from one engine to another.
const compounded = (factor: number, times: number): number =>
  Array.from({ length: times }).reduce<number>((product) => product * factor, 1);

/** The velocity of each projectile of a volley, none when the shooter cannot open a new salvo toward the target. */
const volleyVelocitiesOf = (gun: ProjectileGun, position: Point, target: Point, volleyIndex: number): Point[] => {
  if (gun.type === "ring") {
    // Every other volley of the salvo is turned: staying in a gap is not enough.
    const aims = volleyIndex % 2 === 1 ? TURNED_LEAF_RING_AIMS : LEAF_RING_AIMS;

    return aims.map((aim) => vectorTowards({ x: 0, y: 0 }, aim, AMMUNITION.leaf.speed));
  }
  // A salvo once started goes on to the end.
  if (volleyIndex === 0 && !canOpenSalvo(gun, position, target)) {
    return [];
  }
  if (gun.type === "fan") {
    return fanOf(gun, position, target);
  }

  return [vectorTowards(position, target, AMMUNITION[ammunitionOf(gun)].speed)];
};

// With no angle: each projectile aims at a point shifted across the direction of the target.
const fanOf = ({ count, spread }: FanGun, position: Point, target: Point): Point[] => {
  const ahead = vectorTowards(position, target, 1);

  return Array.from({ length: count }, (_, index) => {
    const aside = (index - (count - 1) / 2) * spread;
    const aim = { x: ahead.x - ahead.y * aside, y: ahead.y + ahead.x * aside };

    return vectorTowards({ x: 0, y: 0 }, aim, AMMUNITION.bitterLeaf.speed);
  });
};

/** The shooter after a volley that leaves `volleysLeft` volleys in its salvo. */
const afterVolley = (gun: ProjectileGun, enemy: Enemy, volleysLeft: number): Enemy => {
  const kind = gun.type === "floret" ? gun.into : enemy.kind;
  if ("volleyGapTicks" in gun && volleysLeft > 0) {
    return { ...enemy, volleysLeft, gunCooldownTicks: gun.volleyGapTicks };
  }

  return { ...enemy, kind, volleysLeft, gunCooldownTicks: cooldownAfterSalvo(gun, enemy), salvosFired: enemy.salvosFired + 1 };
};

// The wait gets shorter in proportion to the life lost.
const cooldownAfterSalvo = (gun: ProjectileGun, { health, maxHealth }: Enemy): number => {
  if (gun.type !== "ring") {
    return gun.cooldownTicks;
  }

  const { cooldownTicks, nearDeathCooldownTicks } = gun;

  return Math.round(nearDeathCooldownTicks + ((cooldownTicks - nearDeathCooldownTicks) * health) / maxHealth);
};
