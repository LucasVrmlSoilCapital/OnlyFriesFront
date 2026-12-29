export interface Point {
  x: number;
  y: number;
}

export interface Prop {
  kind: "barrel" | "table";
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
  /** Point visé tant que la gâchette est tenue. */
  shootAt: Point | null;
  throwAt: Point | null;
}

export interface Player {
  position: Point;
  ketchupCooldownTicks: number;
  burgerCooldownTicks: number;
  burgerCount: number;
  vitamins: number;
  protectedTicks: number;
}

export type EnemyKind = "broccoli" | "carrot" | "corn";

export interface Gun {
  /** Distance au joueur que le tireur cherche à garder, à `tolerance` près. */
  keptDistance: number;
  tolerance: number;
  range: number;
  cooldownTicks: number;
}

export interface EnemySpec {
  radius: number;
  health: number;
  speed: number;
  contactDamage: number;
  points: number;
  gun: Gun | null;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  position: Point;
  health: number;
  gunCooldownTicks: number;
}

export interface Shot {
  id: number;
  position: Point;
  velocity: Point;
}

export interface ThrownBurger {
  id: number;
  from: Point;
  target: Point;
  ticksLeft: number;
}

/** Un bonus dont l'effet dure un temps. */
export type BoostKind = "mayo" | "samurai";

export type DropKind = "fries" | "burger" | BoostKind;

export interface Drop {
  id: number;
  kind: DropKind;
  position: Point;
}

export interface GameState {
  tick: number;
  randomState: number;
  /** Zéro avant la première vague. */
  waveNumber: number;
  ticksBeforeNextWave: number;
  nextId: number;
  player: Player;
  enemies: Enemy[];
  shots: Shot[];
  enemyShots: Shot[];
  thrownBurgers: ThrownBurger[];
  drops: Drop[];
  /** Les ticks qu'il reste à l'effet de chaque bonus, zéro quand il est fini. */
  boostTicks: Record<BoostKind, number>;
  cholesterolScore: number;
  isOver: boolean;
}

export type GameEvent =
  | { type: "shotFired"; shooter: "player" | "enemy"; position: Point }
  | { type: "burgerThrown"; position: Point }
  | { type: "explosion"; position: Point; radius: number }
  | { type: "enemyHit"; enemyId: number; position: Point }
  | { type: "enemyDefeated"; enemyId: number; kind: EnemyKind; position: Point; points: number }
  | { type: "pickup"; kind: DropKind; position: Point }
  | { type: "playerHit"; damage: number }
  | { type: "waveStart"; wave: number }
  | { type: "gameOver"; score: number };

export interface StepResult {
  state: GameState;
  events: GameEvent[];
}
