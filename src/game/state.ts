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
  /** Point visé tant que la gâchette est tenue. */
  shootAt: Point | null;
  /** Vrai quand le tir automatique vise : il tire moins vite que la souris. */
  isAutoShot: boolean;
  throwAt: Point | null;
  /** La touche du rechargement vient d'être enfoncée. */
  isReloadKeyPressed: boolean;
  /** La touche du sprint est tenue. */
  isSprintKeyHeld: boolean;
  /** L'amélioration choisie, lue seulement quand la partie attend ce choix. */
  chosenUpgrade?: UpgradeKind;
}

/** Une arme qui remplace la giclée de ketchup jusqu'à la fin de la partie. */
export type WeaponKind = "picAFrites" | "fricadelle";

/** L'amélioration d'une seule arme, proposée tant que la mascotte tient cette arme. */
export type WeaponUpgradeKind = "fricadelleSpeciale" | "forkPush";

/** Une carte proposée après un boss battu : une amélioration ou une arme. */
export type UpgradeKind = "multiShot" | "blast" | "sprint" | "bigPot" | "salt" | "doubleSauce" | "pickle" | "tartare" | "piliPili" | WeaponKind | WeaponUpgradeKind;

export interface Player {
  position: Point;
  /** Le chemin fait pendant le dernier tick, sprint compris : nul quand la mascotte est arrêtée. */
  lastStep: Point;
  /** Vrai quand elle a couru au dernier tick, la jauge de sprint en train de baisser. */
  isSprinting: boolean;
  ketchupCooldownTicks: number;
  /** Les tirs qui restent dans le pot. */
  shotsLeft: number;
  /** Les ticks avant la fin du rechargement, zéro quand aucun ne court. */
  reloadTicksLeft: number;
  burgerCooldownTicks: number;
  burgerCount: number;
  vitamins: number;
  protectedTicks: number;
  /** Les ticks avant le retour du cornichon usé, zéro quand aucun retour ne court. */
  pickleReturnTicks: number;
  /** De zéro à `SPRINT.refillTicks`. */
  sprintGauge: number;
  /** `null` tant qu'elle n'a pas touché de plaque éclose, et de nouveau après une seconde hors de toute plaque éclose. */
  sporeExposure: SporeExposure | null;
}

export interface SporeExposure {
  /** Les ticks passés dans des plaques écloses depuis la dernière remise à zéro. */
  ticksInside: number;
  /** Les ticks de suite hors de toute plaque éclose, zéro quand elle y est. */
  ticksOutside: number;
}

/** Le chou de Bruxelles géant et le chicon sont les boss. `endiveHeart` est le chicon qui a perdu ses feuilles. */
export type BossKind = "sprout" | "endive" | "endiveHeart";

/** Le brocoli à mesure qu'il lance sa tête : deux fleurons, puis sa seule couronne, puis le trognon nu. */
export type TrimmedBroccoliKind = "broccoliTwoFlorets" | "broccoliCrownOnly" | "broccoliStalk";

export type EnemyKind = "broccoli" | TrimmedBroccoliKind | "carrot" | "tomato" | "corn" | "peapod" | "pea" | "chili" | "onion" | "mushroom" | "garlic" | BossKind;

export type Gun = ProjectileGun | SporeGun;

export type ProjectileGun = AimedGun | RingGun | FanGun | FloretGun;

/** Les tirs d'une arme qui se suivent de près : `volleys` volées, `volleyGapTicks` entre deux. */
export interface Salvo {
  volleys: number;
  volleyGapTicks: number;
}

/** Une arme sans portée, qui lance des projectiles en éventail vers la cible. */
export interface FanGun extends Salvo {
  type: "fan";
  cooldownTicks: number;
  /** Le nombre de projectiles, centrés sur la cible. */
  count: number;
  /** L'écart entre deux projectiles voisins, en part de la distance parcourue. */
  spread: number;
}

/** Une arme qui crache des projectiles tout autour du tireur, sans viser. */
export interface RingGun extends Salvo {
  type: "ring";
  /** L'attente entre deux salves à pleine vie. Elle raccourcit avec la vie du tireur. */
  cooldownTicks: number;
  nearDeathCooldownTicks: number;
  firstVisit: { volleys: number; leafSpeed: number };
}

/** Une arme dont le porteur garde ses distances. */
export interface KeptDistanceGun {
  /** Distance au joueur que le tireur cherche à garder, à `tolerance` près. */
  keptDistance: number;
  tolerance: number;
  cooldownTicks: number;
}

export interface AimedGun extends KeptDistanceGun {
  type: "aimed";
  range: number;
}

/** Une arme dont le porteur lance une partie de lui-même, un projectile à la fois, sans garder ses distances. */
export interface FloretGun {
  type: "floret";
  ammunition: AmmunitionKind;
  /** Après son tir, le légume devient un légume `into`. */
  into: EnemyKind;
  range: number;
  cooldownTicks: number;
  /** La durée de l'élan, visible avant chaque tir. Hors de portée, l'attente ne descend pas en dessous. */
  windupTicks: number;
}

/** Une arme qui sème de toute distance une plaque de spores sur le chemin de la mascotte, sans projectile. */
export interface SporeGun extends KeptDistanceGun {
  type: "spores";
}

/** Ce qu'un légume fait de plus que marcher et tirer. */
export type Power = BurstPower | SplitPower | DashPower | LayersPower | JumpPower | SpeedUpPower;

/** Le légume accélère ses voisins, mais ni ses pareils ni les boss. */
export interface SpeedUpPower {
  type: "speedUp";
  reach: number;
  speedFactor: number;
}

/** Battu, le légume éclate en une couronne de projectiles. */
export interface BurstPower {
  type: "burst";
  ammunition: AmmunitionKind;
}

/** Battu, le légume libère d'autres légumes. */
export interface SplitPower {
  type: "split";
  into: EnemyKind;
}

/** À portée, le légume prend son élan puis fonce tout droit là où se tenait la mascotte. */
export interface DashPower {
  type: "dash";
  range: number;
  windupTicks: number;
  dashTicks: number;
  dashSpeed: number;
  /** Le temps de marche avant de pouvoir recommencer. */
  restTicks: number;
  /** La charge laisse une traînée de feu sur son chemin et, à sa fin, des boules de feu tout autour du légume. */
  leavesFire?: true;
}

export interface Dash {
  phase: "windup" | "dashing" | "resting";
  ticksLeft: number;
  /** La direction de la charge, de longueur 1, fixée au début de l'élan. */
  direction: Point;
}

/** Le légume s'accroupit, saute là où se tenait la mascotte et déclenche un souffle en retombant. */
export interface JumpPower {
  type: "jump";
  /** Le temps au sol avant de recommencer. */
  restTicks: number;
  crouchTicks: number;
  airTicks: number;
  blastRadius: number;
  blastDamage: number;
}

/** `target` : l'endroit où le légume retombe, fixé quand il s'accroupit. */
export type Jump =
  | { phase: "resting"; ticksLeft: number }
  | { phase: "crouching"; ticksLeft: number; target: Point }
  | { phase: "airborne"; ticksLeft: number; from: Point; target: Point }
  | { phase: "landing"; target: Point };

/** La vie du légume est partagée en couches égales ; chaque couche perdue le fait marcher plus vite. */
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
  /** Un boss a sa barre à l'écran et lâche toujours un objet. */
  isBoss: boolean;
  gun: Gun | null;
  power: Power | null;
  /** La distance à la mascotte à laquelle le légume s'arrête, sans reculer quand elle approche. */
  holdingDistance?: number;
  /** Une salve de l'arme sur `everySalvos` est la grande feuille, à partir de la deuxième. */
  bigLeaf?: { everySalvos: number };
  /** Tombé à `atHealthShare` de sa vie, le légume devient un légume `into`. */
  shedding?: { into: EnemyKind; atHealthShare: number };
  /** Tombé à `atHealthShare` de sa vie, le légume appelle une fois sa garde de petits pois. */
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
  /** Les volées qu'il reste à tirer dans la salve en cours, zéro entre deux salves. */
  volleysLeft: number;
  /** La charge du légume, de l'élan au repos. `null` avant l'élan, après le repos, et pour un légume qui ne charge pas. */
  dash: Dash | null;
  /** Vrai quand un boss a déjà appelé sa garde. */
  hasCalledGuard: boolean;
  /** `null` pour un légume qui ne saute pas. */
  jump: Jump | null;
  /** Vrai quand un oignon a déjà lâché son nuage. */
  hasReleasedCloud: boolean;
  /** Les ticks avant que le feu du pili-pili puisse le brûler de nouveau. */
  burnCooldownTicks: number;
}

/** Un ennemi d'une vague qui attend une place pour arriver. */
export type WaitingEnemy = Pick<Enemy, "kind" | "health">;

export interface Shot {
  id: number;
  position: Point;
  velocity: Point;
}

/** Une giclée de ketchup, qui s'arrête au premier légume qu'elle touche. */
export interface KetchupShot extends Shot {
  kind: "ketchup";
}

/** La petite fourchette du pic à frites. */
export interface FryForkShot extends Shot {
  kind: "fryFork";
  /** Les légumes déjà traversés. */
  piercedEnemyIds: number[];
}

/** La fricadelle lancée, qui revient dans la main de la mascotte. */
export interface FricadelleShot extends Shot {
  kind: "fricadelle";
  /** Ce qu'il reste à voler avant le demi-tour. */
  reachLeft: number;
  isReturning: boolean;
  /** Les légumes déjà traversés depuis le lancer, ou depuis le demi-tour. */
  piercedEnemyIds: number[];
}

/** Un tir de la mascotte. */
export type PlayerShot = KetchupShot | FryForkShot | FricadelleShot;

/** Le grain du maïs et son pop-corn, le fleuron du brocoli, sa couronne et ses petits fleurons, la feuille du chou, la feuille amère du chicon, le pépin de la tomate ou la boule de feu du piment. */
export type AmmunitionKind = "kernel" | "popcorn" | "floret" | "crown" | "smallFloret" | "leaf" | "bitterLeaf" | "seed" | "fireBall";

export interface Ammunition {
  speed: number;
  radius: number;
  damage: number;
  /** Limite le vol. Sans lui ni `burst`, le projectile file jusqu'à un décor ou au bord de la carte. */
  reachTicks?: number;
  /**
   * De combien le projectile se déporte vers sa droite quand il s'éloigne de 1 de son point de départ. Sans lui, il file
   * tout droit.
   */
  bend?: number;
  /** Au point visé, le projectile éclate en morceaux de la munition `into`. */
  burst?: { into: AmmunitionKind; shape: BurstShape };
}

/** Une croix de quatre morceaux ou un anneau de huit. */
export type BurstShape = "cross" | "ring";

export interface EnemyShot extends Shot {
  kind: AmmunitionKind;
  /** Les ticks de vol qu'il reste à un projectile à courte portée, ou avant qu'un projectile éclate. */
  ticksLeft?: number;
  /** Le point d'où le projectile est parti, gardé pour celui qui courbe sa route. */
  thrownFrom?: Point;
}

/** La grande feuille d'un boss : elle vole vers la mascotte et revient à celui qui l'a lancée. */
export interface BigLeaf {
  id: number;
  position: Point;
  throwerId: number;
  thrownFrom: Point;
  /** Le bout de l'aller, d'où la feuille fait demi-tour. */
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

/** Un rond au sol, qui reste là où il est né et disparaît au bout d'un temps. */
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

/** Collé à la mascotte, le nuage n'a pas de place à lui. */
export interface StuckOnionCloud {
  id: number;
  phase: "stuck";
  ticksLeft: number;
}

/** Le nuage lâché par un oignon : il vole vers la mascotte, puis reste collé à elle. */
export type OnionCloud = FlyingOnionCloud | StuckOnionCloud;

/** La plaque de spores d'un champignon. */
export type SporePatch = GroundZone;

/** Un des feux d'une traînée. */
export type TrailFlame = GroundZone;

/** La flaque qu'un légume battu laisse derrière lui. */
export type TartarePuddle = GroundZone;

/** Un des feux que le pili-pili fait laisser à la mascotte. */
export type PiliPiliFlame = GroundZone;

/** Un bonus dont l'effet dure un temps. */
export type BoostKind = "mayo" | "samurai";

export type DropKind = "fries" | "burger" | BoostKind;

export interface Drop {
  id: number;
  kind: DropKind;
  position: Point;
  /** Les ticks avant que l'objet disparaisse s'il n'est pas ramassé. */
  ticksLeft: number;
}

/**
 * Le tour d'attaque des boss d'un duo : qui a attaqué en dernier, et les ticks avant que l'autre boss puisse attaquer.
 * Ces ticks couvrent la fin de la dernière attaque, plus `duoAttackGapTicks`.
 */
export interface DuoTurn {
  lastAttackerId: number;
  ticksLeft: number;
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
  /** Dans leur ordre d'arrivée. */
  waitingEnemies: WaitingEnemy[];
  shots: PlayerShot[];
  enemyShots: EnemyShot[];
  bigLeaves: BigLeaf[];
  /** `null` hors d'un duo, et quand l'un comme l'autre peut attaquer. */
  duoTurn: DuoTurn | null;
  thrownBurgers: ThrownBurger[];
  drops: Drop[];
  onionClouds: OnionCloud[];
  sporePatches: SporePatch[];
  trailFlames: TrailFlame[];
  tartarePuddles: TartarePuddle[];
  piliPiliFlames: PiliPiliFlame[];
  /** Les ticks qu'il reste à l'effet de chaque bonus, zéro quand il est fini. */
  boostTicks: Record<BoostKind, number>;
  /** Le nombre de fois que chaque amélioration a été choisie. */
  upgrades: Record<UpgradeKind, number>;
  /**
   * Les ticks avant que la partie attende le choix d'une amélioration : zéro quand elle l'attend, `null` quand aucun
   * choix n'est dû.
   */
  upgradeOfferTicks: number | null;
  /** Les cartes entre lesquelles le joueur choisit, vide quand aucun choix n'est dû. */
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
