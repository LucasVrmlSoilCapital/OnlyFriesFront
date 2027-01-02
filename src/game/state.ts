export interface Point {
  x: number;
  y: number;
}

export interface Prop {
  kind: "barrel" | "table" | "sacks" | "crates" | "fountain";
  position: Point;
  radius: number;
}

type AxisDirection = -1 | 0 | 1;

export interface MoveDirection {
  x: AxisDirection;
  y: AxisDirection;
}

export interface TickInput {
  move: MoveDirection;
  /** Point aimed at while the trigger is held. */
  shootAt: Point | null;
  /** True when automatic shooting aims: it shoots slower than the mouse. */
  isAutoShot: boolean;
  throwAt: Point | null;
  /** The reload key has just been pressed. */
  isReloadKeyPressed: boolean;
  /** The sprint key is held. */
  isSprintKeyHeld: boolean;
  /** The chosen upgrade, read only when the game is waiting for this choice. */
  chosenUpgrade?: UpgradeKind;
}

/** A weapon that replaces the squirt of ketchup until the end of the game. */
export type WeaponKind = "picAFrites" | "fricadelle";

/** The upgrade of a single weapon, offered while the mascot holds that weapon. */
export type WeaponUpgradeKind = "fricadelleSpeciale" | "forkPush";

/** A card offered after a beaten boss: an upgrade or a weapon. */
export type UpgradeKind = "multiShot" | "blast" | "sprint" | "bigPot" | "salt" | "doubleSauce" | "pickle" | "tartare" | "piliPili" | WeaponKind | WeaponUpgradeKind;

export interface Player {
  position: Point;
  /** The way covered during the last tick, sprint included: zero when the mascot is stopped. */
  lastStep: Point;
  /** True when she sprinted in the last tick, with the sprint gauge going down. */
  isSprinting: boolean;
  ketchupCooldownTicks: number;
  /** The shots left in the pot. */
  shotsLeft: number;
  /** The ticks before the reload ends, zero when none is running. */
  reloadTicksLeft: number;
  burgerCooldownTicks: number;
  burgerCount: number;
  vitamins: number;
  protectedTicks: number;
  /** The ticks before the used pickle returns, zero when no return is running. */
  pickleReturnTicks: number;
  /** From zero to `SPRINT.refillTicks`. */
  sprintGauge: number;
  /** `null` until she has touched a hatched patch, and again after a second outside any hatched patch. */
  sporeExposure: SporeExposure | null;
}

export interface SporeExposure {
  /** The ticks spent in hatched patches since the last reset. */
  ticksInside: number;
  /** The ticks in a row outside any hatched patch, zero when she is in one. */
  ticksOutside: number;
}

/** The giant Brussels sprout and the chicory are the bosses. `endiveHeart` is the chicory that has lost its leaves. */
export type BossKind = "sprout" | "endive" | "endiveHeart";

/** The broccoli as it throws its head away: two florets, then only its crown, then the bare stalk. */
export type TrimmedBroccoliKind = "broccoliTwoFlorets" | "broccoliCrownOnly" | "broccoliStalk";

export type EnemyKind = "broccoli" | TrimmedBroccoliKind | "carrot" | "tomato" | "corn" | "peapod" | "pea" | "chili" | "onion" | "mushroom" | "garlic" | BossKind;

export type Gun = ProjectileGun | SporeGun;

export type ProjectileGun = AimedGun | RingGun | FanGun | FloretGun;

/** The shots of a weapon that follow each other closely: `volleys` volleys, `volleyGapTicks` between two. */
export interface Salvo {
  volleys: number;
  volleyGapTicks: number;
}

/** A weapon with no range, which throws projectiles in a fan toward the target. */
export interface FanGun extends Salvo {
  type: "fan";
  cooldownTicks: number;
  /** The number of projectiles, centred on the target. */
  count: number;
  /** The gap between two neighbouring projectiles, as a share of the distance covered. */
  spread: number;
}

/** A weapon that spits projectiles all around the shooter, without aiming. */
export interface RingGun extends Salvo {
  type: "ring";
  /** The wait between two salvos at full life. It gets shorter with the shooter's life. */
  cooldownTicks: number;
  nearDeathCooldownTicks: number;
  firstVisit: { volleys: number; leafSpeed: number };
}

/** A weapon whose carrier keeps its distance. */
export interface KeptDistanceGun {
  /** Distance to the player that the shooter tries to keep, within `tolerance`. */
  keptDistance: number;
  tolerance: number;
  cooldownTicks: number;
}

export interface AimedGun extends KeptDistanceGun {
  type: "aimed";
  range: number;
}

/** A weapon whose carrier throws a part of itself, one projectile at a time, without keeping its distance. */
export interface FloretGun {
  type: "floret";
  ammunition: AmmunitionKind;
  /** After its shot, the vegetable becomes an `into` vegetable. */
  into: EnemyKind;
  range: number;
  cooldownTicks: number;
  /** The length of the wind-up, visible before each shot. Out of range, the wait does not go below it. */
  windupTicks: number;
}

/** A weapon that sows from any distance a patch of spores on the mascot's way, with no projectile. */
export interface SporeGun extends KeptDistanceGun {
  type: "spores";
}

/** What a vegetable does beyond walking and shooting. */
export type Power = BurstPower | SplitPower | DashPower | LayersPower | JumpPower | SpeedUpPower;

/** The vegetable speeds up its neighbours, but neither its own kind nor the bosses. */
export interface SpeedUpPower {
  type: "speedUp";
  reach: number;
  speedFactor: number;
}

/** Once beaten, the vegetable bursts into a crown of projectiles. */
export interface BurstPower {
  type: "burst";
  ammunition: AmmunitionKind;
}

/** Once beaten, the vegetable releases other vegetables. */
export interface SplitPower {
  type: "split";
  into: EnemyKind;
}

/** In range, the vegetable winds up then dashes straight to where the mascot stood. */
export interface DashPower {
  type: "dash";
  range: number;
  windupTicks: number;
  dashTicks: number;
  dashSpeed: number;
  /** The walking time before it can start again. */
  restTicks: number;
  /** The dash leaves a trail of fire on its way and, at its end, fire balls all around the vegetable. */
  leavesFire?: true;
}

export interface Dash {
  phase: "windup" | "dashing" | "resting";
  ticksLeft: number;
  /** The direction of the dash, of length 1, set at the start of the wind-up. */
  direction: Point;
}

/** The vegetable crouches, jumps to where the mascot stood and sets off a blast on landing. */
export interface JumpPower {
  type: "jump";
  /** The time on the ground before starting again. */
  restTicks: number;
  crouchTicks: number;
  airTicks: number;
  blastRadius: number;
  blastDamage: number;
}

/** `target`: where the vegetable lands, set when it crouches. */
export type Jump =
  | { phase: "resting"; ticksLeft: number }
  | { phase: "crouching"; ticksLeft: number; target: Point }
  | { phase: "airborne"; ticksLeft: number; from: Point; target: Point }
  | { phase: "landing"; target: Point };

/** The vegetable's life is split into equal layers; each lost layer makes it walk faster. */
export interface LayersPower {
  type: "layers";
  count: number;
  addedSpeed: number;
}

export interface EnemySpec {
  radius: number;
  health: number;
  speed: number;
  contactDamage: number;
  points: number;
  /** A boss has its bar on screen and always drops an object. */
  isBoss: boolean;
  gun: Gun | null;
  power: Power | null;
  /** The distance to the mascot at which the vegetable stops, without backing away when she comes closer. */
  holdingDistance?: number;
  /** One salvo of the weapon in `everySalvos` is the big leaf, from the second one on. */
  bigLeaf?: { everySalvos: number };
  /** Down to `atHealthShare` of its life, the vegetable becomes an `into` vegetable. */
  shedding?: { into: EnemyKind; atHealthShare: number };
  /** Down to `atHealthShare` of its life, the vegetable calls its guard of peas once. */
  guardCall?: { atHealthShare: number };
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  position: Point;
  health: number;
  maxHealth: number;
  gunCooldownTicks: number;
  salvosFired: number;
  /** The volleys left to fire in the current salvo, zero between two salvos. */
  volleysLeft: number;
  /**
   * The vegetable's dash, from wind-up to rest. `null` before the wind-up, after the rest, and for a vegetable that
   * does not dash.
   */
  dash: Dash | null;
  /** True when a boss has already called its guard. */
  hasCalledGuard: boolean;
  /** `null` for a vegetable that does not jump. */
  jump: Jump | null;
  /** True when an onion has already let go its cloud. */
  hasReleasedCloud: boolean;
  /** The ticks before the pili-pili fire can burn it again. */
  burnCooldownTicks: number;
}

/** An enemy of a wave that waits for a place to arrive. */
export type WaitingEnemy = Pick<Enemy, "kind" | "health">;

export interface Shot {
  id: number;
  position: Point;
  velocity: Point;
}

/** A squirt of ketchup, which stops at the first vegetable it touches. */
export interface KetchupShot extends Shot {
  kind: "ketchup";
}

/** The small fork of the fry fork. */
export interface FryForkShot extends Shot {
  kind: "fryFork";
  /** The vegetables already gone through. */
  piercedEnemyIds: number[];
}

/** The thrown fricadelle, which comes back to the mascot's hand. */
export interface FricadelleShot extends Shot {
  kind: "fricadelle";
  /** What is left to fly before turning back. */
  reachLeft: number;
  isReturning: boolean;
  /** The vegetables already gone through since the throw, or since turning back. */
  piercedEnemyIds: number[];
}

export type PlayerShot = KetchupShot | FryForkShot | FricadelleShot;

/**
 * The corn's kernel and its popcorn, the broccoli's floret, crown and small florets, the sprout's leaf, the chicory's
 * bitter leaf, the tomato's seed or the chili's fire ball.
 */
export type AmmunitionKind = "kernel" | "popcorn" | "floret" | "crown" | "smallFloret" | "leaf" | "bitterLeaf" | "seed" | "fireBall";

export interface Ammunition {
  speed: number;
  radius: number;
  damage: number;
  /** Limits the flight. Without it or `burst`, the projectile flies until it hits a prop or the edge of the map. */
  reachTicks?: number;
  /**
   * How far the projectile drifts to its right when it moves 1 away from its starting point. Without it, it flies
   * straight.
   */
  bend?: number;
  /** At the aimed point, the projectile bursts into pieces of the `into` ammunition. */
  burst?: { into: AmmunitionKind; shape: BurstShape };
}

/** A cross of four pieces or a ring of eight. */
export type BurstShape = "cross" | "ring";

export interface EnemyShot extends Shot {
  kind: AmmunitionKind;
  /** The ticks of flight left for a short range projectile, or before a projectile bursts. */
  ticksLeft?: number;
  /** The point the projectile left from, kept for one that bends its path. */
  thrownFrom?: Point;
}

/** A boss's big leaf: it flies toward the mascot and comes back to the one who threw it. */
export interface BigLeaf {
  id: number;
  position: Point;
  throwerId: number;
  thrownFrom: Point;
  /** The end of the way out, where the leaf turns back. */
  turnPoint: Point;
  ticksFlown: number;
}

export interface ThrownBurger {
  id: number;
  thrownFrom: Point;
  target: Point;
  ticksLeft: number;
  blastRadius: number;
}

/** A circle on the ground, which stays where it appeared and disappears after a time. */
export interface GroundZone {
  id: number;
  position: Point;
  ticksLeft: number;
}

export interface FlyingOnionCloud {
  id: number;
  phase: "flying";
  position: Point;
}

/** Stuck to the mascot, the cloud has no position of its own. */
export interface StuckOnionCloud {
  id: number;
  phase: "stuck";
  ticksLeft: number;
}

/** The cloud let go by an onion: it flies toward the mascot, then stays stuck to her. */
export type OnionCloud = FlyingOnionCloud | StuckOnionCloud;

/** A mushroom's patch of spores. */
export type SporePatch = GroundZone;

/** One of the fires of a trail. */
export type TrailFlame = GroundZone;

/** The puddle a beaten vegetable leaves behind. */
export type TartarePuddle = GroundZone;

/** One of the fires the pili-pili makes the mascot leave. */
export type PiliPiliFlame = GroundZone;

/** A boost whose effect lasts for a time. */
export type BoostKind = "mayo" | "samurai";

export type DropKind = "fries" | "burger" | BoostKind;

export interface Drop {
  id: number;
  kind: DropKind;
  position: Point;
  /** The ticks before the object disappears if it is not picked up. */
  ticksLeft: number;
}

/**
 * The attack turn of the bosses of a duo: who attacked last, and the ticks before the other boss can attack. These
 * ticks cover the end of the last attack, plus `duoAttackGapTicks`.
 */
export interface DuoTurn {
  lastAttackerId: number;
  ticksLeft: number;
}

export interface GameState {
  tick: number;
  randomState: number;
  /** Zero before the first wave. */
  waveNumber: number;
  ticksBeforeNextWave: number;
  nextId: number;
  player: Player;
  enemies: Enemy[];
  /** In their order of arrival. */
  waitingEnemies: WaitingEnemy[];
  shots: PlayerShot[];
  enemyShots: EnemyShot[];
  bigLeaves: BigLeaf[];
  /** `null` outside a duo, and when either one can attack. */
  duoTurn: DuoTurn | null;
  thrownBurgers: ThrownBurger[];
  drops: Drop[];
  onionClouds: OnionCloud[];
  sporePatches: SporePatch[];
  trailFlames: TrailFlame[];
  tartarePuddles: TartarePuddle[];
  piliPiliFlames: PiliPiliFlame[];
  /** The ticks left on the effect of each boost, zero when it is over. */
  boostTicks: Record<BoostKind, number>;
  /** The number of times each upgrade has been chosen. */
  upgrades: Record<UpgradeKind, number>;
  /**
   * The ticks before the game waits for the choice of an upgrade: zero when it is waiting, `null` when no choice is
   * due.
   */
  upgradeOfferTicks: number | null;
  /** The cards the player chooses between, empty when no choice is due. */
  upgradeOffer: UpgradeKind[];
  cholesterolScore: number;
  isOver: boolean;
}

export type GameEvent =
  | { type: "shotFired"; shooter: "player" | "enemy"; position: Point }
  | { type: "reloadStarted" }
  | { type: "reloadEnded" }
  | { type: "burgerThrown"; position: Point }
  | { type: "explosion"; position: Point; radius: number }
  | { type: "bossLanded"; position: Point; radius: number }
  | { type: "onionCloudReleased"; position: Point }
  | { type: "onionCloudCaughtPlayer"; position: Point }
  | { type: "floretThrown"; position: Point }
  | { type: "fireTrailLit"; position: Point }
  | { type: "fireBallsThrown"; position: Point }
  | { type: "shotBurst"; position: Point }
  | { type: "fricadelleBurst"; position: Point; radius: number }
  | { type: "enemyPushed"; positionBeforePush: Point; position: Point }
  | { type: "enemyHit"; enemyId: number; position: Point }
  | { type: "enemyDefeated"; enemyId: number; kind: EnemyKind; position: Point; points: number }
  | { type: "pickup"; kind: DropKind; position: Point }
  | { type: "playerHit"; damage: number }
  | { type: "waveStart"; wave: number }
  | { type: "bossArrived"; wave: number }
  | { type: "gameOver"; score: number };

export interface StepResult {
  state: GameState;
  events: GameEvent[];
}
