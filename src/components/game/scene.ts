import {
  AMMUNITION,
  AmmunitionKind,
  AUTO_SHOOTING,
  BossKind,
  bossesOfWave,
  canOpenSalvo,
  createGame,
  DropKind,
  ENEMIES,
  Enemy,
  EnemyKind,
  GameEvent,
  GameState,
  hasPot,
  heldWeapon,
  isAirborne,
  lostLayersOf,
  Point,
  Shot,
  sightCenter,
  stepGame,
  TickInput,
  UPGRADES,
} from "../../game";
import { distanceBetween } from "../../game/geometry";
import { cameraOrigin, followMascot } from "./camera";
import { AutoAim, Controls } from "./controls";
import { toView } from "./projection";
import { isTrainWhistling } from "./train";

export type MascotFace = "idle" | "blink" | "glance" | "shooting" | "fiery" | "hurt" | "happy" | "over";
export type EnemyFace = "angry" | "blink" | "grimace" | "charging" | "stuck" | "hurt";

/** `1`: facing the right of the screen. */
export type Facing = 1 | -1;

export interface MascotLook {
  shootingTicks: number;
  hurtTicks: number;
  happyTicks: number;
  ticksSinceOver: number;
  isWalking: boolean;
  facing: Facing;
  /** The side of the screen the mascot sprints to, `null` when it is not sprinting. */
  runningToward: Facing | null;
}

export interface EnemyLook {
  hurtTicks: number;
  isWalking: boolean;
  facing: Facing;
}

type EffectContent =
  | { type: "vanish"; position: Point; kind: EnemyKind }
  | { type: "points"; position: Point; points: number }
  | { type: "splash"; position: Point; splat: SplatKind }
  | { type: "blast"; position: Point; radius: number }
  | { type: "slam"; position: Point; radius: number }
  | { type: "sauceBurst"; position: Point; radius: number }
  | { type: "pushStreaks"; positionBeforePush: Point; position: Point }
  | { type: "sparkle"; position: Point; kind: DropKind }
  | { type: "wave"; wave: number }
  | { type: "boss"; bosses: BossKind[] }
  | { type: "shedding"; position: Point }
  | { type: "peel"; position: Point }
  | { type: "dust"; position: Point }
  | { type: "shake" };

/**
 * What a tick did: the events of the rules, and those only the scene knows (the train whistle, the sprint
 * start, the fork thrown).
 */
export type SceneEvent = GameEvent | { type: "trainWhistle" } | { type: "sprintStart" } | { type: "forkThrown" };

export type Effect = EffectContent & { age: number };

export type SplatKind = "ketchup" | AmmunitionKind;

export interface Stain {
  id: number;
  position: Point;
  splat: SplatKind;
  size: number;
}

/** A game and what is needed to draw it: the expressions, the trails and the running effects. */
export interface Scene {
  game: GameState;
  /** The map point at the center of the screen. */
  camera: Point;
  /** Also advances before the start and after the end: the animations do not stop. */
  frame: number;
  mascot: MascotLook;
  enemyLooks: Record<number, EnemyLook>;
  effects: Effect[];
  stains: Stain[];
  /** What the last tick did. */
  events: SceneEvent[];
}

/** The duration of each effect, in ticks. */
export const EFFECT_TICKS: Record<Effect["type"], number> = {
  vanish: 40,
  points: 55,
  splash: 22,
  blast: 36,
  slam: 36,
  sauceBurst: 24,
  pushStreaks: 14,
  peel: 30,
  shedding: 70,
  sparkle: 30,
  wave: 110,
  boss: 110,
  shake: 16,
  dust: 24,
};

export const SHOOTING_TICKS = 14;
const HURT_TICKS = 36;
const TICKS_BETWEEN_DUST_PUFFS = 5;
const HAPPY_TICKS = 50;
const ENEMY_HURT_TICKS = 18;
// A shooter puffs its cheeks just before shooting.
const CHARGING_TICKS = 30;
// Below this share of its life, the tomato swells: it is about to burst.
const SWOLLEN_HEALTH_SHARE = 0.5;
const AMMUNITION_KINDS = Object.keys(AMMUNITION) as AmmunitionKind[];
const MAXIMUM_STAINS = 70;

// At rest, the mascot blinks then looks aside, in a loop.
const MASCOT_IDLE_LOOP = { length: 240, blinkUntil: 8, glanceFrom: 150, glanceUntil: 200 };
// Each enemy runs the same loop, offset by its number so they do not grimace in chorus.
const ENEMY_IDLE_LOOP = { length: 200, offsetPerId: 67, blinkUntil: 7, grimaceFrom: 120, grimaceUntil: 160 };

export const createScene = (seed: number): Scene => {
  const game = createGame(seed);

  return {
    game,
    camera: sightCenter(game.player.position),
    frame: 0,
    mascot: { shootingTicks: 0, hurtTicks: 0, happyTicks: 0, ticksSinceOver: 0, isWalking: false, facing: 1, runningToward: null },
    enemyLooks: {},
    effects: [],
    stains: [],
    events: [],
  };
};

/** A frame before the game starts: no tick of the rules is played, but the characters are animated. */
export const advanceIdleScene = (scene: Scene): Scene => ({ ...scene, frame: scene.frame + 1 });

export const advanceScene = (scene: Scene, input: TickInput): Scene => {
  const { state: game, events } = stepGame(scene.game, input);
  const stoppedShots = [
    // Only a stopped squirt splashes ketchup: not the fork, nor the Fricadelle back in hand.
    ...stoppedShotsOf(scene.game.shots.filter((shot) => shot.kind === "ketchup"), game.shots, "ketchup"),
    ...AMMUNITION_KINDS.flatMap((kind) => stoppedShotsOf(shotsOfKind(scene.game, kind), game.enemyShots, kind)),
  ];
  const ongoingEffects = scene.effects
    .map((effect) => ({ ...effect, age: effect.age + 1 }))
    .filter((effect) => effect.age < EFFECT_TICKS[effect.type]);
  const mascot = nextMascotLook(scene, game, events, input);
  const frame = scene.frame + 1;
  const isRaisingDust = mascot.runningToward !== null && frame % TICKS_BETWEEN_DUST_PUFFS === 0;
  const newEffects = [
    ...events.flatMap(effectsOf),
    ...peelsOf(scene.game, game),
    ...sheddingsOf(scene.game, game),
    ...(isRaisingDust ? [{ type: "dust" as const, position: scene.game.player.position, age: 0 }] : []),
    ...stoppedShots.map(({ position, splat }) => ({ type: "splash" as const, position, splat, age: 0 })),
  ];
  const newStains = [...stoppedShots.map((stopped) => ({ ...stopped, size: 1 })), ...blastStainsOf(events, game.tick)];
  const soundOnlyEvents: SceneEvent[] = [
    ...(isTrainWhistling(frame) ? [{ type: "trainWhistle" as const }] : []),
    ...(mascot.runningToward !== null && scene.mascot.runningToward === null ? [{ type: "sprintStart" as const }] : []),
  ];

  return {
    game,
    camera: followMascot(scene.camera, game.player.position),
    frame,
    mascot,
    enemyLooks: nextEnemyLooks(scene, game, events),
    effects: [...ongoingEffects, ...newEffects],
    stains: [...scene.stains, ...newStains].slice(-MAXIMUM_STAINS),
    events: [...withForksThrown(events, game.upgrades), ...soundOnlyEvents],
  };
};

/** Plays a tick with the input of the controls, aimed with the camera the player is looking at. */
export const advanceSceneWithControls = (scene: Scene, controls: Controls): Scene =>
  advanceScene(scene, controls.readTickInput(cameraOrigin(scene.camera), autoAimOf(scene.game), scene.game.upgradeOffer));

export const autoAimOf = (game: GameState): AutoAim => {
  const nearest = nearestEnemyPosition(game);
  const reach = hasPot(game.upgrades) ? AUTO_SHOOTING.reach : UPGRADES.fricadelle.reach;
  const isInReach = nearest !== null && distanceBetween(game.player.position, nearest) <= reach;

  return { shootAt: isInReach ? nearest : null, throwAt: nearest };
};

export const mascotFace = ({ game, frame, mascot }: Scene): MascotFace => {
  if (game.isOver) {
    return "over";
  }
  if (mascot.hurtTicks > 0) {
    return "hurt";
  }
  if (mascot.happyTicks > 0) {
    return "happy";
  }
  if (game.boostTicks.samurai > 0) {
    return "fiery";
  }
  if (mascot.shootingTicks > 0) {
    return "shooting";
  }

  const moment = frame % MASCOT_IDLE_LOOP.length;
  if (moment < MASCOT_IDLE_LOOP.blinkUntil) {
    return "blink";
  }
  if (moment >= MASCOT_IDLE_LOOP.glanceFrom && moment < MASCOT_IDLE_LOOP.glanceUntil) {
    return "glance";
  }

  return "idle";
};

export const enemyFace = ({ game, frame, enemyLooks }: Scene, enemy: Enemy): EnemyFace => {
  // The vegetables won: they mock.
  if (game.isOver) {
    return "grimace";
  }
  // During the whole jump, even when hit: the grimace announces the landing.
  if (isJumping(enemy)) {
    return "grimace";
  }
  if ((enemyLooks[enemy.id]?.hurtTicks ?? 0) > 0) {
    return "hurt";
  }
  if (enemy.dash?.phase === "dashing") {
    return "grimace";
  }
  if (enemy.dash?.phase === "windup" || isAboutToShoot(enemy, game.player.position) || isAboutToBurst(enemy)) {
    return "charging";
  }
  if (game.boostTicks.mayo > 0) {
    return "stuck";
  }

  const moment = (frame + enemy.id * ENEMY_IDLE_LOOP.offsetPerId) % ENEMY_IDLE_LOOP.length;
  if (moment < ENEMY_IDLE_LOOP.blinkUntil) {
    return "blink";
  }
  if (moment >= ENEMY_IDLE_LOOP.grimaceFrom && moment < ENEMY_IDLE_LOOP.grimaceUntil) {
    return "grimace";
  }

  return "angry";
};

export const isJumping = ({ jump }: Enemy): boolean => jump !== null && jump.phase !== "resting";

export const isAboutToBurst = ({ kind, health, maxHealth }: Enemy): boolean =>
  ENEMIES[kind].power?.type === "burst" && health <= maxHealth * SWOLLEN_HEALTH_SHARE;

export const isAboutToThrow = (enemy: Enemy, player: Point): boolean =>
  ENEMIES[enemy.kind].gun?.type === "floret" && isAboutToShoot(enemy, player);

const stoppedShotsOf = (previous: Shot[], current: Shot[], splat: SplatKind) => {
  const flyingIds = new Set(current.map((shot) => shot.id));

  return previous
    .filter((shot) => !flyingIds.has(shot.id))
    .map(({ id, position, velocity }) => ({
      id,
      position: { x: position.x + velocity.x, y: position.y + velocity.y },
      splat,
    }));
};

// The `shotFired` event does not say what the mascot shoots with: with the fry fork, its shot is a thrown fork.
const withForksThrown = (events: GameEvent[], upgrades: GameState["upgrades"]): SceneEvent[] => {
  if (heldWeapon(upgrades) !== "picAFrites") {
    return events;
  }

  return events.map((event) => (event.type === "shotFired" && event.shooter === "player" ? { type: "forkThrown" } : event));
};

const shotsOfKind = ({ enemyShots }: GameState, kind: AmmunitionKind) =>
  enemyShots.filter((shot) => shot.kind === kind);

const effectsOf = (event: GameEvent): Effect[] => {
  switch (event.type) {
    case "enemyDefeated":
      return [
        { type: "vanish", position: event.position, kind: event.kind, age: 0 },
        { type: "points", position: event.position, points: event.points, age: 0 },
      ];
    case "explosion":
      return [
        { type: "blast", position: event.position, radius: event.radius, age: 0 },
        { type: "shake", age: 0 },
      ];
    case "fricadelleBurst":
      return [{ type: "sauceBurst", position: event.position, radius: event.radius, age: 0 }];
    case "enemyPushed":
      return [{ type: "pushStreaks", positionBeforePush: event.positionBeforePush, position: event.position, age: 0 }];
    case "pickup":
      return [{ type: "sparkle", position: event.position, kind: event.kind, age: 0 }];
    case "waveStart":
      return [{ type: "wave", wave: event.wave, age: 0 }];
    case "bossArrived":
      return [
        { type: "boss", bosses: bossesOfWave(event.wave), age: 0 },
        { type: "shake", age: 0 },
      ];
    case "bossLanded":
      return [
        { type: "slam", position: event.position, radius: event.radius, age: 0 },
        { type: "shake", age: 0 },
      ];
    case "playerHit":
      return [{ type: "shake", age: 0 }];
    default:
      return [];
  }
};

const peelsOf = (previous: GameState, current: GameState): Effect[] => {
  const previousLostLayersById = new Map(previous.enemies.map((enemy) => [enemy.id, lostLayersOf(enemy)]));

  return current.enemies
    .filter((enemy) => lostLayersOf(enemy) > (previousLostLayersById.get(enemy.id) ?? 0))
    .map(({ position }) => ({ type: "peel", position, age: 0 }));
};

const sheddingsOf = (previous: GameState, current: GameState): Effect[] => {
  const previousKindsById = new Map(previous.enemies.map((enemy) => [enemy.id, enemy.kind]));

  return current.enemies
    .filter((enemy) => hasShed(previousKindsById.get(enemy.id), enemy.kind))
    .map(({ position }) => ({ type: "shedding", position, age: 0 }));
};

// A broccoli also changes kind, at each floret thrown, without losing leaves.
const hasShed = (previous: EnemyKind | undefined, current: EnemyKind): boolean =>
  previous !== undefined && ENEMIES[previous].shedding?.into === current;

// An explosion leaves a large sauce puddle. Its negative number does not clash with those of the shots.
const blastStainsOf = (events: GameEvent[], tick: number): Stain[] =>
  events.flatMap((event) =>
    event.type === "explosion" ? [{ id: -tick, position: event.position, splat: "ketchup", size: 4 }] : [],
  );

const nextMascotLook = ({ game: previous, mascot }: Scene, game: GameState, events: GameEvent[], input: TickInput) => {
  const hasEvent = (type: GameEvent["type"]) => events.some((event) => event.type === type);
  const hasShot = events.some((event) => event.type === "shotFired" && event.shooter === "player");
  const lookedAt = input.shootAt ?? game.player.position;
  const from = input.shootAt === null ? previous.player.position : game.player.position;
  // The meter only drops when the mascot sprints.
  const isRunning = !game.isOver && game.player.sprintGauge < previous.player.sprintGauge;

  return {
    shootingTicks: hasShot || hasEvent("burgerThrown") ? SHOOTING_TICKS : countDown(mascot.shootingTicks),
    hurtTicks: hasEvent("playerHit") ? HURT_TICKS : countDown(mascot.hurtTicks),
    happyTicks: hasEvent("pickup") ? HAPPY_TICKS : countDown(mascot.happyTicks),
    ticksSinceOver: game.isOver ? mascot.ticksSinceOver + 1 : 0,
    isWalking: !game.isOver && isElsewhere(previous.player.position, game.player.position),
    facing: facingFrom(from, lookedAt, mascot.facing),
    runningToward: isRunning ? facingFrom(previous.player.position, game.player.position, mascot.runningToward ?? mascot.facing) : null,
  };
};

const nextEnemyLooks = (scene: Scene, game: GameState, events: GameEvent[]): Record<number, EnemyLook> => {
  const previousPositions = new Map(scene.game.enemies.map((enemy) => [enemy.id, enemy.position]));
  const hitIds = new Set(events.flatMap((event) => (event.type === "enemyHit" ? [event.enemyId] : [])));

  return Object.fromEntries(
    game.enemies.map((enemy) => {
      const { id, position } = enemy;
      const previous = scene.enemyLooks[id];
      const look: EnemyLook = {
        hurtTicks: hitIds.has(id) ? ENEMY_HURT_TICKS : countDown(previous?.hurtTicks ?? 0),
        // At the end of the game, the vegetables hop in place.
        // A vegetable's legs do not run while it jumps.
        isWalking: game.isOver || (!isJumping(enemy) && isElsewhere(previousPositions.get(id) ?? position, position)),
        facing: facingFrom(position, game.player.position, previous?.facing ?? 1),
      };

      return [id, look];
    }),
  );
};

const nearestEnemyPosition = ({ player, enemies }: GameState): Point | null => {
  const distanceTo = (enemy: Enemy) => distanceBetween(enemy.position, player.position);
  // A vegetable in the air cannot be hit: auto shooting aims at the ground.
  const [nearest] = enemies.filter((enemy) => !isAirborne(enemy)).sort((one, other) => distanceTo(one) - distanceTo(other));

  return nearest?.position ?? null;
};

// A ready weapon is not enough: the shooter must also be able to open a volley toward the mascot.
const isAboutToShoot = ({ kind, position, gunCooldownTicks }: Enemy, player: Point): boolean => {
  const { gun } = ENEMIES[kind];

  if (gun === null || gunCooldownTicks > (gun.type === "floret" ? gun.windupTicks : CHARGING_TICKS)) {
    return false;
  }

  return canOpenSalvo(gun, position, player);
};

const countDown = (ticks: number): number => Math.max(0, ticks - 1);

const isElsewhere = (from: Point, to: Point): boolean => from.x !== to.x || from.y !== to.y;

// When the aimed point is straight up or down on screen, the character stays turned as before.
const facingFrom = (from: Point, to: Point, previous: Facing): Facing => {
  const offset = toView(to).x - toView(from).x;
  if (Math.abs(offset) < 1) {
    return previous;
  }

  return offset > 0 ? 1 : -1;
};
